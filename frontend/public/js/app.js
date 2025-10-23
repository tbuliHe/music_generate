// ============ 全局变量 ============
const API_BASE_URL = '/api';
let currentJobId = null;
let pollInterval = null;

// ============ 初始化 ============
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
    setupEventListeners();
    loadTasks();
});

function initializeApp() {
    // 从本地存储恢复 API Key
    const savedApiKey = localStorage.getItem('ttapi_key');
    if (savedApiKey) {
        document.getElementById('apiKey').value = savedApiKey;
    }
}

// ============ 事件监听 ============
function setupEventListeners() {
    // 标签页切换
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', switchTab);
    });

    // 表单模式切换
    document.querySelectorAll('input[name="custom"]').forEach(radio => {
        radio.addEventListener('change', toggleMode);
    });

    // 范围滑块
    document.getElementById('styleWeight').addEventListener('input', (e) => {
        document.getElementById('styleWeightValue').textContent = e.target.value;
    });

    document.getElementById('weirdness').addEventListener('input', (e) => {
        document.getElementById('weirdnessValue').textContent = e.target.value;
    });

    // 提交表单
    document.getElementById('generateForm').addEventListener('submit', handleGenerateMusic);
}

// ============ 标签页切换 ============
function switchTab(e) {
    const tabName = e.target.closest('.nav-btn').dataset.tab;
    
    // 移除激活状态
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
    
    // 添加激活状态
    e.target.closest('.nav-btn').classList.add('active');
    document.getElementById(tabName).classList.add('active');

    // 切换到任务列表时刷新
    if (tabName === 'tasks') {
        loadTasks();
    }
}

// ============ 模式切换 ============
function toggleMode(e) {
    const isCustom = e.target.value === 'true';
    
    document.getElementById('inspirationMode').style.display = isCustom ? 'none' : 'block';
    document.getElementById('customMode').style.display = isCustom ? 'block' : 'none';

    // 更新表单验证规则
    const gptPrompt = document.getElementById('gptPrompt');
    const lyrics = document.getElementById('lyrics');
    
    if (isCustom) {
        gptPrompt.removeAttribute('required');
        lyrics.setAttribute('required', 'required');
    } else {
        gptPrompt.setAttribute('required', 'required');
        lyrics.removeAttribute('required');
    }
}

// ============ 生成音乐 ============
async function handleGenerateMusic(e) {
    e.preventDefault();

    const isCustom = document.querySelector('input[name="custom"]:checked').value === 'true';
    const custom = isCustom;
    
    // 构建请求体
    const requestBody = {
        mv: document.getElementById('mv').value,
        custom: custom,
        instrumental: document.getElementById('instrumental').checked,
        isStorage: document.getElementById('isStorage').checked,
    };

    // 音色性别（可选）
    const vocalGender = document.getElementById('vocalGender').value;
    if (vocalGender) {
        requestBody.vocal_gender = vocalGender;
    }

    // 风格权重
    const styleWeight = parseFloat(document.getElementById('styleWeight').value);
    if (styleWeight !== 0.5 || custom) {
        requestBody.style_weight = styleWeight;
    }

    // 奇妙度权重
    const weirdness = parseFloat(document.getElementById('weirdness').value);
    if (weirdness !== 0.5 || custom) {
        requestBody.weirdness_constraint = weirdness;
    }

    if (custom) {
        // 自定义模式
        const title = document.getElementById('title').value;
        if (!title) {
            showAlert('请输入歌曲标题', 'error');
            return;
        }
        
        const lyrics = document.getElementById('lyrics').value;
        if (!lyrics) {
            showAlert('请输入歌词', 'error');
            return;
        }

        requestBody.title = title;
        requestBody.prompt = lyrics;

        const tags = document.getElementById('tags').value;
        if (tags) {
            requestBody.tags = tags;
        }

        const negativeTags = document.getElementById('negativeTags').value;
        if (negativeTags) {
            requestBody.negative_tags = negativeTags;
        }

        requestBody.auto_lyrics = document.getElementById('autoLyrics').checked;
    } else {
        // 灵感模式
        const gptPrompt = document.getElementById('gptPrompt').value;
        if (!gptPrompt) {
            showAlert('请输入音乐提示词', 'error');
            return;
        }
        requestBody.gpt_description_prompt = gptPrompt;
    }

    try {
        showLoadingModal(true, '正在发送请求...');
        
        const response = await fetch(`${API_BASE_URL}/generate-music`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestBody)
        });

        const data = await response.json();

        if (data.status === 'SUCCESS') {
            currentJobId = data.data.jobId;
            showAlert(`✓ 任务已创建，正在生成音乐...`, 'success');
            startPolling(currentJobId);
            
            // 重置表单
            document.getElementById('generateForm').reset();
            document.getElementById('inspirationMode').style.display = 'block';
            document.getElementById('customMode').style.display = 'none';
        } else {
            showAlert(`✗ 生成失败: ${data.message}`, 'error');
            showLoadingModal(false);
        }
    } catch (error) {
        console.error('Error:', error);
        showAlert(`✗ 请求失败: ${error.message}`, 'error');
        showLoadingModal(false);
    }
}

// ============ 轮询查询任务 ============
function startPolling(jobId) {
    let pollCount = 0;
    const maxPolls = 120; // 最多轮询2小时（每次1分钟间隔）

    pollInterval = setInterval(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/task/${jobId}`);
            const data = await response.json();

            if (data.status === 'SUCCESS') {
                const taskData = data.data;
                const progress = taskData.progress || '0%';
                
                updatePollingUI(progress);

                // 生成完成
                if (progress === '100%' || taskData.musics) {
                    clearInterval(pollInterval);
                    showLoadingModal(false);
                    displayResults(taskData);
                    showAlert('✓ 音乐生成完成！', 'success');
                    loadTasks(); // 刷新任务列表
                }
            } else if (data.status === 'ERROR') {
                clearInterval(pollInterval);
                showLoadingModal(false);
                showAlert(`✗ 生成失败: ${data.message}`, 'error');
            }

            pollCount++;
            if (pollCount >= maxPolls) {
                clearInterval(pollInterval);
                showLoadingModal(false);
                showAlert('✗ 查询超时，请稍后在任务历史中查看', 'error');
            }
        } catch (error) {
            console.error('Polling error:', error);
        }
    }, 10000); // 每10秒轮询一次
}

function updatePollingUI(progress) {
    const progressText = document.getElementById('progressText');
    if (progressText) {
        progressText.textContent = `进度: ${progress}`;
    }
}

// ============ 显示结果 ============
function displayResults(data) {
    const resultPanel = document.getElementById('resultPanel');
    const resultContent = document.getElementById('resultContent');

    if (!data.musics || data.musics.length === 0) {
        resultContent.innerHTML = '<p>暂无生成结果</p>';
        resultPanel.style.display = 'block';
        return;
    }

    let html = '';
    data.musics.forEach((music, index) => {
        html += createMusicCard(music, index);
    });

    resultContent.innerHTML = html;
    resultPanel.style.display = 'block';

    // 滚动到结果区域
    resultPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function createMusicCard(music, index) {
    return `
        <div class="music-card">
            <div class="music-card-header">
                <div>
                    <div class="music-card-title">${music.title || `音乐 ${index + 1}`}</div>
                    <div class="task-id">ID: ${music.musicId}</div>
                </div>
                <span class="status-badge status-success">✓ 完成</span>
            </div>

            ${music.imageUrl ? `<img src="${music.imageUrl}" alt="${music.title}" class="music-card-image">` : ''}

            <div class="music-card-meta">
                <div class="meta-item">
                    <strong>标签:</strong>
                    <span>${music.tags || '未设置'}</span>
                </div>
            </div>

            ${music.audioUrl ? `
                <div class="music-card-audio">
                    <audio controls>
                        <source src="${music.audioUrl}" type="audio/mpeg">
                        您的浏览器不支持音频播放
                    </audio>
                </div>
            ` : ''}

            <div class="music-card-actions">
                ${music.audioUrl ? `
                    <a href="${music.audioUrl}" download class="btn btn-primary btn-small">
                        📥 下载音乐
                    </a>
                ` : ''}
                ${music.videoUrl ? `
                    <a href="${music.videoUrl}" download class="btn btn-primary btn-small">
                        📹 下载视频
                    </a>
                ` : ''}
            </div>

            ${music.prompt ? `
                <div style="margin-top: 15px; padding: 12px; background: var(--background); border-radius: 6px; font-size: 13px;">
                    <strong style="display: block; margin-bottom: 8px;">歌词预览:</strong>
                    <pre style="font-family: inherit; white-space: pre-wrap; word-wrap: break-word;">${music.prompt}</pre>
                </div>
            ` : ''}
        </div>
    `;
}

// ============ 加载任务列表 ============
async function loadTasks() {
    try {
        const tasksList = document.getElementById('tasksList');
        tasksList.innerHTML = '<p class="loading">加载中...</p>';

        const response = await fetch(`${API_BASE_URL}/tasks`);
        const data = await response.json();

        if (data.status === 'SUCCESS' && data.data && data.data.length > 0) {
            let html = '';
            
            // 按时间倒序排列
            data.data.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

            data.data.forEach(task => {
                html += createTaskItem(task);
            });

            tasksList.innerHTML = html;

            // 添加点击事件
            document.querySelectorAll('.task-item').forEach(item => {
                item.addEventListener('click', () => viewTask(item.dataset.jobId));
            });
        } else {
            tasksList.innerHTML = '<p class="loading">暂无任务</p>';
        }
    } catch (error) {
        console.error('Error loading tasks:', error);
        document.getElementById('tasksList').innerHTML = `
            <p class="loading">加载失败: ${error.message}</p>
        `;
    }
}

function createTaskItem(task) {
    const progress = task.progress || task.data?.progress || '未知';
    const statusClass = progress === '100%' || task.data?.musics ? 'status-success' : 'status-processing';
    const statusText = progress === '100%' || task.data?.musics ? '完成' : '处理中';
    
    const createdAt = new Date(task.created_at).toLocaleString('zh-CN');

    return `
        <div class="task-item" data-job-id="${task.jobId}">
            <div class="task-info">
                <div style="font-weight: 600;">任务 #${task.jobId.substring(0, 8)}</div>
                <div class="task-time">${createdAt}</div>
                <div class="task-id">${task.jobId}</div>
            </div>
            <div style="display: flex; gap: 12px; align-items: center;">
                <div style="text-align: right;">
                    <div style="font-size: 14px;">进度: ${progress}</div>
                </div>
                <span class="status-badge ${statusClass}">${statusText}</span>
            </div>
        </div>
    `;
}

async function viewTask(jobId) {
    try {
        showLoadingModal(true, '加载任务信息...');

        const response = await fetch(`${API_BASE_URL}/task/${jobId}`);
        const data = await response.json();

        showLoadingModal(false);

        if (data.status === 'SUCCESS' && data.data) {
            displayResults(data.data);
            
            // 切换到生成页面
            document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
            
            document.querySelector('[data-tab="generate"]').classList.add('active');
            document.getElementById('generate').classList.add('active');
        } else {
            showAlert('获取任务信息失败', 'error');
        }
    } catch (error) {
        console.error('Error viewing task:', error);
        showLoadingModal(false);
        showAlert(`获取失败: ${error.message}`, 'error');
    }
}

// ============ 设置相关 ============
function saveApiKey() {
    const apiKey = document.getElementById('apiKey').value;
    if (apiKey) {
        localStorage.setItem('ttapi_key', apiKey);
        showAlert('✓ API Key 已保存', 'success');
    } else {
        showAlert('✗ 请输入 API Key', 'error');
    }
}

// ============ UI 辅助函数 ============
function showAlert(message, type = 'info') {
    const alertId = 'alert-' + Date.now();
    const alertHtml = `
        <div class="alert alert-${type}" id="${alertId}">
            <span>${message}</span>
            <button class="alert-close" onclick="document.getElementById('${alertId}').remove();">×</button>
        </div>
    `;

    const panel = document.querySelector('.panel');
    if (panel) {
        panel.insertAdjacentHTML('beforeend', alertHtml);
    }

    // 3秒后自动移除
    setTimeout(() => {
        const alert = document.getElementById(alertId);
        if (alert) alert.remove();
    }, 3000);
}

function showLoadingModal(show, text = '加载中...') {
    const modal = document.getElementById('loadingModal');
    const loadingText = document.getElementById('loadingText');
    
    if (show) {
        loadingText.textContent = text;
        modal.style.display = 'flex';
    } else {
        modal.style.display = 'none';
    }
}
