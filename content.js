// 防止重复处理的标志
let isProcessing = false;

const configs = {
    'chatgpt.com': {
        input: '#prompt-textarea',
        send: 'button[data-testid="send-button"]',
        name: 'ChatGPT'
    },
    'gemini.google.com': {
        input: 'div[role="textbox"]',
        send: 'button[aria-label*="发送"], button[aria-label*="Send"]',
        name: 'Gemini'
    },
    'claude.ai': {
        input: 'div[contenteditable="true"]',
        send: 'button[aria-label*="Send Message"], button[aria-label*="发送"]',
        name: 'Claude'
    },
    'grok.com': {
        input: 'textarea',
        send: 'button[aria-label*="Send"], button[class*="send"]',
        name: 'Grok'
    },
    'chat.deepseek.com': {
        input: 'textarea',
        send: 'div[class*="send-button"]',
        name: 'DeepSeek'
    }
};

const logger = {
    log: (...args) => console.log('[MinionsHub]', ...args),
    error: (...args) => console.error('[MinionsHub]', ...args)
};

// 极致的文本注入逻辑：模拟真实输入
async function injectText(el, text) {
    el.focus();
    
    // 1. 清空
    if (el.isContentEditable) el.innerText = '';
    else el.value = '';

    // 2. 模拟序列
    const events = ['focus', 'beforeinput', 'input', 'change', 'blur'];
    
    // 对于 contenteditable，使用 execCommand 是最稳妥的，它能触发框架的 internal state 更新
    if (el.isContentEditable) {
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(el);
        selection.removeAllRanges();
        selection.addRange(range);
        document.execCommand('insertText', false, text);
    } else {
        el.value = text;
        events.forEach(type => {
            el.dispatchEvent(new Event(type, { bubbles: true }));
        });
    }
    
    // 特殊：针对某些框架（如 Gemini）需要额外触发一次 input
    el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
}

async function handleSetPrompt(text) {
    if (isProcessing) return;
    try {
        isProcessing = true;
        const host = window.location.hostname;
        let config = null;
        for (const domain in configs) {
            if (host.includes(domain)) { config = configs[domain]; break; }
        }

        // 查找输入框
        let input = config ? document.querySelector(config.input) : document.querySelector('textarea, [contenteditable="true"]');
        if (!input) throw new Error('Input not found');

        logger.log(`检测到平台: ${config?.name || '未知'}, 正在注入...`);
        await injectText(input, text);

        // 稍微等待框架渲染
        await new Promise(r => setTimeout(r, 600));

        // 查找并触发发送按钮
        let btn = config ? document.querySelector(config.send) : null;
        if (!btn) {
            // 通用备选方案
            const buttons = Array.from(document.querySelectorAll('button'));
            btn = buttons.find(b => /send|发送|submit/i.test(b.innerText + b.ariaLabel + b.title));
        }

        if (btn) {
            logger.log('触发发送按钮');
            btn.click();
            // 补刀方案：模拟鼠标点击
            ['mousedown', 'mouseup'].forEach(t => btn.dispatchEvent(new MouseEvent(t, { bubbles: true })));
        } else {
            // 最后尝试：对输入框敲回车
            input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true }));
        }
        
        window.parent.postMessage({ type: 'IFRAME_STATUS_UPDATE', status: 'success' }, '*');
    } catch (e) {
        logger.error(e.message);
        window.parent.postMessage({ type: 'IFRAME_STATUS_UPDATE', status: 'error' }, '*');
    } finally {
        setTimeout(() => isProcessing = false, 1500);
    }
}

window.addEventListener('message', (event) => {
    if (event.data?.type === 'SEND_MESSAGE') {
        handleSetPrompt(event.data.text);
    }
});
