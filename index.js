const PROVIDERS = [
    { id: 'chatgpt', name: 'ChatGPT', url: 'https://chatgpt.com' },
    { id: 'gemini', name: 'Gemini', url: 'https://gemini.google.com' },
    { id: 'grok', name: 'Grok', url: 'https://grok.com' },
    { id: 'claude', name: 'Claude', url: 'https://claude.ai' },
    { id: 'deepseek', name: 'DeepSeek', url: 'https://chat.deepseek.com' },
    { id: 'perplexity', name: 'Perplexity', url: 'https://www.perplexity.ai' },
    { id: 'mistral', name: 'Mistral', url: 'https://mistral.ai' },
    { id: 'kimi', name: 'Kimi', url: 'https://kimi.moonshot.cn' },
    { id: 'doubao', name: '豆包', url: 'https://doubao.com' },
    { id: 'yiyan', name: '文心一言', url: 'https://yiyan.baidu.com' },
    { id: 'tongyi', name: '通义千问', url: 'https://tongyi.aliyun.com' }
];

document.addEventListener('DOMContentLoaded', () => {
    const chatGrid = document.getElementById('chat-grid');
    const inputText = document.getElementById('input-text');
    const sendBtn = document.getElementById('send-btn');
    const inputPanel = document.getElementById('input-panel');
    const btnMini = document.getElementById('btn-mini');
    const btnToMini = document.getElementById('btn-to-mini');
    const btnToggleTall = document.getElementById('btn-toggle-tall');

    let currentSlots = ['chatgpt', 'gemini', 'grok'];
    let inputState = 'normal'; // mini, normal, tall

    // 1. 状态切换逻辑
    function setInputState(state) {
        inputState = state;
        if (state === 'mini') {
            inputPanel.classList.add('hidden');
            btnMini.classList.remove('hidden');
        } else {
            inputPanel.classList.remove('hidden');
            btnMini.classList.add('hidden');
            
            if (state === 'tall') {
                inputText.style.height = '300px';
                inputPanel.style.width = '800px';
            } else {
                inputText.style.height = '44px';
                inputPanel.style.width = '600px';
                updateInputHeight();
            }
        }
    }

    function updateInputHeight() {
        if (inputState === 'tall') return;
        inputText.style.height = 'auto';
        inputText.style.height = Math.min(inputText.scrollHeight, 200) + 'px';
    }

    // 1. 渲染固定 3 栏网格
    function renderGrid() {
        chatGrid.innerHTML = '';
        chatGrid.className = "flex-1 grid grid-cols-3 gap-4 p-4 overflow-hidden";
        currentSlots.forEach((providerId, index) => {
            const provider = PROVIDERS.find(p => p.id === providerId) || PROVIDERS[0];
            const wrapper = document.createElement('div');
            wrapper.className = 'group bg-[#020617] rounded-3xl border border-slate-800/60 shadow-2xl overflow-hidden flex flex-col relative hover:border-blue-500/30 transition-all duration-500';
            const optionsHtml = PROVIDERS.map(p => `<option value="${p.id}" ${p.id === providerId ? 'selected' : ''}>${p.name}</option>`).join('');
            wrapper.innerHTML = `
                <div class="absolute top-4 left-4 z-10">
                    <select class="slot-select bg-slate-900/80 backdrop-blur-xl px-3 py-1.5 rounded-xl text-[11px] font-black tracking-tight text-slate-400 border border-slate-800 outline-none cursor-pointer hover:text-slate-200 transition-all shadow-2xl">
                        ${optionsHtml}
                    </select>
                </div>
                <iframe src="${provider.url}" class="w-full h-full border-none ai-frame" data-slot="${index}"></iframe>
            `;
            wrapper.querySelector('.slot-select').addEventListener('change', (e) => {
                const newId = e.target.value;
                wrapper.querySelector('iframe').src = PROVIDERS.find(p => p.id === newId).url;
                currentSlots[index] = newId;
            });
            chatGrid.appendChild(wrapper);
        });
    }


    // 3. 发送消息
    async function sendMessage() {
        const text = inputText.value.trim();
        if (!text) return;
        sendBtn.disabled = true;
        const iframes = document.querySelectorAll('.ai-frame');
        const promises = Array.from(iframes).map(iframe => {
            return new Promise((resolve) => {
                iframe.contentWindow.postMessage({ type: 'SEND_MESSAGE', text }, '*');
                const handler = (e) => {
                    if (e.data?.type === 'IFRAME_STATUS_UPDATE' && e.source === iframe.contentWindow) {
                        window.removeEventListener('message', handler);
                        resolve();
                    }
                };
                window.addEventListener('message', handler);
                setTimeout(() => { window.removeEventListener('message', handler); resolve(); }, 8000);
            });
        });
        await Promise.all(promises);
        inputText.value = '';
        if (inputState !== 'tall') setInputState('normal');
        sendBtn.disabled = false;
    }

    // 4. 事件绑定
    btnMini.addEventListener('click', () => setInputState('normal'));
    btnToMini.addEventListener('click', () => setInputState('mini'));
    btnToggleTall.addEventListener('click', () => {
        setInputState(inputState === 'tall' ? 'normal' : 'tall');
    });

    inputText.addEventListener('input', updateInputHeight);
    sendBtn.addEventListener('click', sendMessage);
    inputText.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey && inputState !== 'tall') {
            e.preventDefault();
            sendMessage();
        }
    });

    renderGrid();
});
