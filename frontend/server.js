const express = require('express');
const cors = require('cors');
const axios = require('axios');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:5000';

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 静态文件
app.use(express.static('public'));

// API 路由 - 生成音乐
app.post('/api/generate-music', async (req, res) => {
  try {
    const response = await axios.post(`${BACKEND_URL}/api/generate-music`, req.body);
    res.json(response.data);
  } catch (error) {
    console.error('Error:', error.message);
    res.status(error.response?.status || 500).json({
      status: 'ERROR',
      message: error.response?.data?.message || error.message
    });
  }
});

// API 路由 - 查询任务状态
app.get('/api/task/:jobId', async (req, res) => {
  try {
    const response = await axios.get(`${BACKEND_URL}/api/task/${req.params.jobId}`);
    res.json(response.data);
  } catch (error) {
    console.error('Error:', error.message);
    res.status(error.response?.status || 500).json({
      status: 'ERROR',
      message: error.response?.data?.message || error.message
    });
  }
});

// API 路由 - 获取所有任务
app.get('/api/tasks', async (req, res) => {
  try {
    const response = await axios.get(`${BACKEND_URL}/api/tasks`);
    res.json(response.data);
  } catch (error) {
    console.error('Error:', error.message);
    res.status(500).json({
      status: 'ERROR',
      message: error.message
    });
  }
});

// API 路由 - 生成歌词
app.post('/api/generate-lyrics', async (req, res) => {
  try {
    const response = await axios.post(`${BACKEND_URL}/api/generate-lyrics`, req.body);
    res.json(response.data);
  } catch (error) {
    console.error('Error:', error.message);
    res.status(error.response?.status || 500).json({
      status: 'ERROR',
      message: error.response?.data?.message || error.message
    });
  }
});

app.listen(PORT, () => {
  console.log(`前端服务器运行在 http://localhost:${PORT}`);
  console.log(`后端 URL: ${BACKEND_URL}`);
});
