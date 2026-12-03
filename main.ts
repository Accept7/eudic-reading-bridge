import { execFile } from 'node:child_process';
import {
  App, MarkdownView, Modal, Notice, Platform, Plugin, PluginSettingTab,
  SecretComponent, Setting,
} from 'obsidian';
import { getStudyLists, saveToEudic, StudyList } from './eudic';
import { asTerm, eudicUrl } from './terms';

interface Preferences {
  toolbar: boolean;
  secret: string;
  studyList: string;
  studyLists: StudyList[];
}
const defaults: Preferences = { toolbar: true, secret: '', studyList: '', studyLists: [] };

const appId = 'com.eusoft.eudic';

// Keep selected text out of the script source and off the user's clipboard.
const runMacService = `
ObjC.import('AppKit');
function run([action, text]) {
  const service = action === 'lookup' ? 'Eudic • 翻译选中内容' : 'Eudic • 朗读选中内容';
  const pasteboard = $.NSPasteboard.pasteboardWithUniqueName;
  try {
    pasteboard.clearContents;
    pasteboard.setStringForType(text, $.NSPasteboardTypeString);
    if (!$.NSPerformService(service, pasteboard)) throw Error('Eudic service unavailable');
  } finally {
    pasteboard.releaseGlobally;
  }
}
`;

export default class EudicBridge extends Plugin {
  preferences!: Preferences;
  private toolbar?: HTMLElement;
  private frame?: number;

  async onload() {
    if (!Platform.isMacOS) {
      new Notice('欧路随读目前仅支持 macOS。');
      return;
    }
    this.preferences = { ...defaults, ...await this.loadData() };
    this.addSettingTab(new BridgeSettings(this.app, this));
    this.addRibbonIcon('book-open', '欧路随读：输入查词', () => this.prompt());
    this.addCommand({ id: 'search-word', name: '输入单词查词', callback: () => this.prompt() });
    this.addCommand({
      id: 'lookup-selection', name: '在欧路查询选中文字',
      callback: () => this.selected(text => this.lookup(text)),
    });
    this.addCommand({
      id: 'save-word', name: '把选中的英文单词收藏到欧路',
      callback: () => this.selected(text => this.save(text)),
    });
    this.addCommand({
      id: 'translate-selection', name: '用欧路翻译选中文字',
      callback: () => this.selected(text => this.service('lookup', text)),
    });
    this.addCommand({
      id: 'speak-selection', name: '用欧路朗读选中文字',
      callback: () => this.selected(text => this.service('speak', text)),
    });
    this.registerEvent(this.app.workspace.on('editor-menu', (menu, editor) => {
      const text = this.queryText(editor.getSelection());
      if (!text) return;
      menu.addItem(item => item.setTitle('在欧路查词').setIcon('book-open').onClick(() => this.perform(() => this.lookup(text))));
      menu.addItem(item => item.setTitle('用欧路翻译').setIcon('languages').onClick(() => this.perform(() => this.service('lookup', text))));
    }));
    this.registerDomEvent(document, 'mouseup', event => {
      const target = event.target;
      if (!this.preferences.toolbar || event.button !== 0 || !(target instanceof HTMLElement) ||
        !target.closest('.markdown-preview-view, .cm-content')) return;
      this.cancelFrame();
      this.frame = requestAnimationFrame(() => {
        this.frame = undefined;
        const text = this.selection();
        if (!text) return;
        const selection = document.getSelection();
        const rect = selection?.rangeCount ? selection.getRangeAt(0).getBoundingClientRect() : undefined;
        this.showToolbar(text, rect?.width ? rect.left : event.clientX, rect?.height ? rect.bottom : event.clientY);
      });
    });
    this.registerDomEvent(document, 'pointerdown', event => {
      this.cancelFrame();
      if (event.target instanceof Node && !this.toolbar?.contains(event.target)) this.dismiss();
    }, { capture: true });
    this.registerDomEvent(document, 'keydown', event => {
      if (event.key === 'Escape' || (!event.metaKey && !event.ctrlKey && event.key.length === 1 &&
        !(event.target instanceof Node && this.toolbar?.contains(event.target)))) this.dismiss();
    });
    this.registerDomEvent(document, 'scroll', () => this.dismiss(), { capture: true, passive: true });
    this.registerDomEvent(window, 'resize', () => this.dismiss());
    this.registerEvent(this.app.workspace.on('active-leaf-change', () => this.dismiss()));
  }

  onunload() { this.cancelFrame(); this.dismiss(); }

  async saveSettings() { await this.saveData(this.preferences); }

  token() {
    return this.preferences.secret ? this.app.secretStorage.getSecret(this.preferences.secret) ?? '' : '';
  }

  private queryText(value: string) {
    const text = value.replace(/[\x00-\x1f\x7f]/gu, ' ').replace(/\s+/gu, ' ').trim();
    return text.length > 0 && text.length <= 1000 ? text : null;
  }

  private selection() {
    const text = document.getSelection()?.toString().trim() ||
      this.app.workspace.getActiveViewOfType(MarkdownView)?.editor.getSelection() || '';
    return this.queryText(text);
  }

  private selected(action: (text: string) => Promise<void>) {
    const text = this.selection();
    if (!text) { new Notice('请先选中文本（最多 1000 字符）。'); return; }
    void this.perform(() => action(text));
  }

  private async perform(action: () => Promise<void>) {
    this.dismiss();
    try { await action(); }
    catch (error) { new Notice(error instanceof Error ? error.message : '欧路操作失败。'); }
  }

  private cancelFrame() {
    if (this.frame !== undefined) cancelAnimationFrame(this.frame);
    this.frame = undefined;
  }

  private dismiss() { this.toolbar?.remove(); this.toolbar = undefined; }

  private showToolbar(text: string, x: number, y: number) {
    this.dismiss();
    const toolbar = document.body.createDiv({ cls: 'eudic-bridge-toolbar' });
    this.toolbar = toolbar;
    toolbar.setAttribute('role', 'group');
    toolbar.setAttribute('aria-label', '欧路随读选词操作');
    const button = (label: string, action: () => Promise<void>) => {
      toolbar.createEl('button', { text: label, type: 'button' }).onclick = () => { void this.perform(action); };
    };
    if (text.length <= 160) button('欧路查词', () => this.lookup(text));
    button('欧路翻译', () => this.service('lookup', text));
    if (this.preferences.studyList && asTerm(text)) button('收藏到欧路', () => this.save(text));
    if (!toolbar.childElementCount) { this.dismiss(); return; }
    const rect = toolbar.getBoundingClientRect();
    toolbar.style.left = Math.max(8, Math.min(x, window.innerWidth - rect.width - 8)) + 'px';
    toolbar.style.top = Math.max(8, y + rect.height + 16 < window.innerHeight ? y + 8 : y - rect.height - 16) + 'px';
  }

  private prompt() {
    const modal = new Modal(this.app);
    modal.setTitle('在欧路查词');
    const form = modal.contentEl.createEl('form', { cls: 'eudic-bridge-form' });
    const input = form.createEl('input', { type: 'search', placeholder: '输入单词或短语' });
    input.setAttribute('aria-label', '单词或短语');
    input.value = this.selection()?.slice(0, 160) ?? '';
    input.maxLength = 160;
    form.createEl('button', { text: '查词', type: 'submit', cls: 'mod-cta' });
    form.onsubmit = event => {
      event.preventDefault();
      const word = this.queryText(input.value);
      if (!word) return;
      modal.close();
      void this.perform(() => this.lookup(word));
    };
    modal.open();
    input.focus();
    input.select();
  }

  private lookup(text: string): Promise<void> {
    if (text.length > 160) return this.service('lookup', text);
    const url = eudicUrl(text);
    return new Promise((resolve, reject) => {
      // 欧路背单词也会注册 eudic://，显式交给词典 App。
      execFile('/usr/bin/open', ['-b', appId, url], { timeout: 10000 }, error =>
        error ? reject(new Error('无法打开欧路词典，请确认桌面版已安装。')) : resolve());
    });
  }

  private service(action: 'lookup' | 'speak', text: string): Promise<void> {
    return new Promise((resolve, reject) => {
      execFile('/usr/bin/osascript', ['-l', 'JavaScript', '-e', runMacService, '--', action, text], { timeout: 12000 }, error => {
        if (!error) resolve();
        else if (action === 'lookup' && text.length <= 160) void this.lookup(text).then(resolve, reject);
        else reject(new Error('欧路系统服务不可用，请确认欧路已安装并启动。'));
      });
    });
  }

  private async save(text: string) {
    const word = asTerm(text);
    if (!word) throw new Error('请选择一个英文单词或短语。');
    await saveToEudic(this.token(), this.preferences.studyList, word);
    new Notice('已收藏到欧路。');
  }
}

class BridgeSettings extends PluginSettingTab {
  constructor(app: App, private bridge: EudicBridge) { super(app, bridge); }
  display() {
    const { containerEl } = this;
    const settings = this.bridge.preferences;
    containerEl.empty();
    new Setting(containerEl).setName('选词后显示欧路按钮')
      .setDesc('点击按钮后才把当前选中的文字交给欧路。')
      .addToggle(toggle => toggle.setValue(settings.toolbar).onChange(async enabled => {
        settings.toolbar = enabled;
        await this.bridge.saveSettings();
      }));
    new Setting(containerEl).setName('欧路生词本').setHeading();
    new Setting(containerEl).setName('欧路授权 Token')
      .setDesc('只在拉取分组和收藏时使用。查词、翻译和朗读无需 Token。')
      .addComponent(el => new SecretComponent(this.app, el).setValue(settings.secret).onChange(async value => {
        settings.secret = value ?? '';
        settings.studyList = '';
        settings.studyLists = [];
        await this.bridge.saveSettings();
        this.display();
      }));
    new Setting(containerEl).setName('欧路生词本分组').addButton(button => button.setButtonText('拉取列表').onClick(async () => {
      button.setDisabled(true);
      try {
        const token = this.bridge.token();
        const lists = await getStudyLists(token);
        if (this.bridge.token() !== token) return;
        settings.studyLists = lists;
        if (!lists.some(list => list.id === settings.studyList)) settings.studyList = '';
        await this.bridge.saveSettings();
        this.display();
        if (!lists.length) new Notice('欧路还没有可用的英语生词本。');
      } catch (error) { new Notice(error instanceof Error ? error.message : '读取列表失败。'); }
      finally { button.setDisabled(false); }
    }));
    new Setting(containerEl).setName('收藏到').addDropdown(dropdown => {
      dropdown.addOption('', '请选择生词本');
      for (const item of settings.studyLists) dropdown.addOption(item.id, item.name);
      dropdown.setValue(settings.studyList).onChange(async value => {
        settings.studyList = value;
        await this.bridge.saveSettings();
      });
    });
  }
}
