import os
from dotenv import load_dotenv

load_dotenv()

# 应用配置
DEBUG = os.getenv('DEBUG', 'False') == 'True'
HOST = os.getenv('HOST', '0.0.0.0')
PORT = int(os.getenv('PORT', 5000))

# API 配置
TTAPI_KEY = os.getenv('TTAPI_KEY', '')
TTAPI_BASE_URL = 'https://api.ttapi.io/suno/v1'

# 前端配置
FRONTEND_URL = os.getenv('FRONTEND_URL', 'http://localhost:3000')

# 数据库/存储配置
DB_PATH = os.getenv('DB_PATH', 'data/tasks.json')
CALLBACK_HOST = os.getenv('CALLBACK_HOST', 'http://localhost:5000')
CALLBACK_PORT = int(os.getenv('CALLBACK_PORT', 5000))

# 任务配置
POLLING_INTERVAL = 10  # 秒
MAX_POLLING_TIME = 7200  # 2小时
