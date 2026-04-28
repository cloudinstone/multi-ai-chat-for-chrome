// 需要注入脚本的域名列表
const allowedDomains = [
    'chatgpt.com',
    'perplexity.ai',
    'doubao.com',
    'yuanbao.tencent.com',
    'tongyi.aliyun.com',
    'yiyan.baidu.com',
    'gemini.google.com',
    'kimi.moonshot.cn',
    'chatglm.cn',
    'metaso.cn',
    'n.cn',
    'x.com'
];

// 检查URL是否需要注入脚本
function shouldInjectScript(url) {
    try {
        const urlObj = new URL(url);
        
        // 过滤掉特殊的chrome URLs
        if (urlObj.protocol === 'chrome:' || 
            urlObj.protocol === 'chrome-extension:' ||
            urlObj.protocol === 'about:' ||
            urlObj.protocol === 'edge:' ||
            urlObj.protocol === 'data:') {
            return false;
        }

        return allowedDomains.some(domain => urlObj.hostname.includes(domain));
    } catch (e) {
        console.error('URL解析失败:', e);
        return false;
    }
}

// 注入content script的规则
const contentScriptRules = [
    {
        id: 1,
        priority: 1,
        condition: {
            urlFilter: '*://*.tencent.com/*',
            resourceTypes: ['main_frame', 'sub_frame']
        },
        action: {
            type: 'modifyHeaders',
            responseHeaders: [
                {
                    header: 'Content-Security-Policy',
                    operation: 'remove'
                }
            ]
        }
    }
];

// 初始化时注册规则
chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: contentScriptRules.map(rule => rule.id),
    addRules: contentScriptRules
});

// 记录已注入脚本的frame
const injectedFrames = new Set();



// 清理已移除的tab的记录
chrome.tabs.onRemoved.addListener((tabId) => {
    for (const frameKey of injectedFrames) {
        if (frameKey.startsWith(`${tabId}-`)) {
            injectedFrames.delete(frameKey);
        }
    }
});

// 监听扩展图标点击事件
chrome.action.onClicked.addListener((tab) => {
    // 在新标签页中打开index.html
    chrome.tabs.create({
        url: chrome.runtime.getURL('index.html')
    });
});

// 监听tab更新事件
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.status === 'loading' && tab.url) {
        // 检查是否需要注入脚本
        if (!shouldInjectScript(tab.url)) {
            return;
        }
        
        // 当页面开始加载时，注入content script
        chrome.scripting.executeScript({
            target: { tabId: tabId },
            files: ['content.js']
        }).catch(err => {
            // 只记录真正的错误，忽略frame removed的错误
            if (!err.message.includes('Frame with ID') && !err.message.includes('was removed')) {
                console.error('注入content script失败:', err);
            }
        });
    }
});

