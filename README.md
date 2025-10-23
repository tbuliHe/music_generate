# AI 音乐生成平台

基于 TTAPI 的 Suno API，实现的完整 AI 音乐生成平台。支持灵感模式和自定义模式、异步回调、任务管理等功能。

## 🎯 功能特性

- ✅ **灵感模式**：根据文字提示词自动生成歌词和音乐
- ✅ **自定义模式**：使用自己的歌词生成音乐
- ✅ **多种模型支持**：chirp-v3-0、chirp-v3-5、chirp-v4、chirp-v4-5、chirp-v5
- ✅ **异步回调**：长时间任务通过异步回调处理
- ✅ **任务管理**：查看任务历史、进度跟踪
- ✅ **音乐下载**：直接下载生成的音乐和视频
- ✅ **高级参数**：支持风格权重、奇妙度、音色性别等参数调整
- ✅ **任务持久化**：所有任务保存到本地

## 📋 项目结构

```
music_generate/
├── frontend/                   # Node.js 前端
│   ├── package.json
│   ├── server.js              # Express 服务器
│   ├── .env                   # 环境变量
│   └── public/
│       ├── index.html         # 主页面
│       ├── css/
│       │   └── style.css      # 样式表
│       └── js/
│           └── app.js         # 前端逻辑
│
├── backend/                    # Python 后端
│   ├── requirements.txt        # Python 依赖
│   ├── app.py                 # Flask 应用
│   ├── config.py              # 配置文件
│   ├── api_client.py          # TTAPI 客户端
│   ├── models.py              # 数据模型
│   ├── callbacks.py           # 回调处理
│   ├── .env                   # 环境变量
│   └── data/                  # 数据存储
│
└── api_doc.md                 # TTAPI 文档
```

## 🚀 快速开始

### 前置要求

- Node.js 14+ 和 npm
- Python 3.8+
- TTAPI 账户和 API Key

### 安装步骤

#### 1. 克隆或创建项目

```bash
cd d:\code\music_generate
```

#### 2. 设置后端

```bash
cd backend

# 安装 Python 依赖
pip install -r requirements.txt

# 配置环境变量
# 编辑 .env 文件，替换 TTAPI_KEY
# TTAPI_KEY=your_actual_api_key_here
```

#### 3. 设置前端

```bash
cd ../frontend

# 安装 Node.js 依赖
npm install

# 前端配置已在 .env 中设置好
# PORT=3000
# BACKEND_URL=http://localhost:5000
```

### 启动应用

#### 启动后端（使用 PowerShell）

```powershell
cd backend
python app.py
```

后端会在 `http://localhost:5000` 启动

#### 启动前端（新的 PowerShell 窗口）

```powershell
cd frontend
npm start
```

前端会在 `http://localhost:3000` 启动

## 📖 使用指南

### 生成音乐

1. **选择模式**
   - **灵感模式**：系统根据你的提示词自动生成歌词和音乐
   - **自定义模式**：你提供歌词，系统生成对应的音乐

2. **配置参数**
   - **模型选择**：推荐使用 chirp-v4（性能和质量均衡）
   - **纯音乐**：选中此项会生成纯音乐（忽略歌词）
   - **音色性别**：选择男性或女性音色

3. **输入内容**
   - **灵感模式**：输入音乐风格和主题描述
   - **自定义模式**：输入歌曲标题、歌词、风格标签

4. **高级参数**（可选）
   - **风格权重**：0-1，控制生成音乐对风格标签的遵循程度
   - **奇妙度权重**：0-1，控制生成音乐的创意程度

5. **生成**
   - 点击"生成音乐"按钮提交任务
   - 系统会通过异步回调获取结果

### 任务历史

- 查看所有已生成的音乐任务
- 实时查看任务进度
- 查看生成结果、歌词预览
- 下载音乐和视频

### 设置

- 存储 TTAPI Key（存储在浏览器本地，不发送到后端）

## 🔧 API 文档

### 前端 API（Node.js）

#### POST /api/generate-music

生成音乐

**请求体：**
```json
{
  "mv": "chirp-v4",
  "custom": false,
  "instrumental": false,
  "gpt_description_prompt": "温暖的爵士乐...",
  "style_weight": 0.5,
  "weirdness_constraint": 0.5,
  "isStorage": true,
  "vocal_gender": "Male"
}
```

**响应：**
```json
{
  "status": "SUCCESS",
  "data": {
    "jobId": "uuid"
  }
}
```

#### GET /api/task/:jobId

查询任务状态

**响应：**
```json
{
  "status": "SUCCESS",
  "data": {
    "jobId": "uuid",
    "progress": "100%",
    "status": "SUCCESS",
    "data": {
      "musics": [...]
    }
  }
}
```

#### GET /api/tasks

获取所有任务

**响应：**
```json
{
  "status": "SUCCESS",
  "data": [...]
}
```

### 后端 API（Python）

#### GET /health

健康检查

## 📝 环境变量

### 后端 (.env)

```
# TTAPI 配置
TTAPI_KEY=your_api_key

# 应用配置
DEBUG=False
HOST=0.0.0.0
PORT=5000

# 前端 URL
FRONTEND_URL=http://localhost:3000

# 回调配置
CALLBACK_HOST=http://localhost
CALLBACK_PORT=5000

# 数据存储路径
DB_PATH=data/tasks.json
```

### 前端 (.env)

```
PORT=3000
BACKEND_URL=http://localhost:5000
```

## 🎨 UI 特色

- 🌙 深色主题设计
- 📱 响应式布局（支持移动设备）
- ⚡ 流畅的动画和过渡效果
- 🎯 直观的用户界面
- 📊 实时进度显示

## 🔄 工作流程

1. **前端提交**：用户在前端填写参数并提交
2. **前端→后端**：前端通过 API 将请求发送到后端
3. **后端→TTAPI**：后端调用 TTAPI，设置异步回调地址
4. **TTAPI 处理**：TTAPI 生成音乐（通常需要几分钟）
5. **异步回调**：TTAPI 生成完成后向后端发送回调
6. **后端保存**：后端接收回调并保存任务结果
7. **前端轮询**：前端定期向后端查询任务状态
8. **显示结果**：任务完成后前端显示音乐和下载链接

## 🐛 调试

### 查看后端日志

```bash
cd backend
python -u app.py  # -u 禁用缓冲以实时查看日志
```

### 查看前端网络请求

在浏览器开发者工具 (F12) 中的 Network 标签查看 API 调用

## 📦 依赖说明

### 前端
- **express**：Web 服务器框架
- **cors**：跨域资源共享
- **axios**：HTTP 客户端（未在 Node.js 后端中使用，但可添加）
- **dotenv**：环境变量管理

### 后端
- **flask**：Web 框架
- **requests**：HTTP 库
- **python-dotenv**：环境变量管理

## ⚙️ 故障排除

### 连接错误

```
Error: connect ECONNREFUSED 127.0.0.1:5000
```

**解决方案**：确保后端服务器已启动，地址和端口正确

### TTAPI Key 错误

```
Error: 401 Unauthorized
```

**解决方案**：检查 .env 中的 TTAPI_KEY 是否正确

### 跨域错误

```
CORS error
```

**解决方案**：确保前端 BACKEND_URL 正确配置

## 📄 许可证

MIT License

## 🤝 贡献

欢迎提交 Issue 和 PR！

## 📞 支持

- TTAPI 文档：查看 `api_doc.md`
- GitHub Issues：提交问题和建议

## 🎉 特别感谢

- TTAPI 提供的强大 API
- Suno 的 AI 音乐生成能力
