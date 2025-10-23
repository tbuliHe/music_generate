from flask import Flask, request, jsonify
from flask_cors import CORS
import logging
from datetime import datetime

from config import DEBUG, HOST, PORT, CALLBACK_HOST, CALLBACK_PORT
from api_client import TTAPIClient
from models import TaskManager, Task
from callbacks import init_callback_handler, get_callback_handler

# 初始化 Flask 应用
app = Flask(__name__)
CORS(app)

# 配置日志
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# 初始化管理器
task_manager = TaskManager()
init_callback_handler(task_manager)
api_client = TTAPIClient()

# ============ 工具函数 ============

def build_callback_url():
    """构建回调 URL"""
    return f'{CALLBACK_HOST}:{CALLBACK_PORT}/api/callback'

def validate_api_key(api_key):
    """验证 API Key"""
    if not api_key or api_key == '':
        return False
    return True

# ============ API 路由 ============

@app.route('/health', methods=['GET'])
def health():
    """健康检查"""
    return jsonify({
        'status': 'OK',
        'timestamp': datetime.now().isoformat()
    })

# 生成音乐
@app.route('/api/generate-music', methods=['POST'])
def generate_music():
    """
    生成音乐 API
    
    Body:
    {
        "mv": "chirp-v4",
        "custom": false,
        "gpt_description_prompt": "...",
        ...
    }
    """
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({
                'status': 'ERROR',
                'message': '请求体为空'
            }), 400
        
        # 验证必需参数
        required_fields = ['mv', 'custom']
        for field in required_fields:
            if field not in data:
                return jsonify({
                    'status': 'ERROR',
                    'message': f'缺少必需参数: {field}'
                }), 400
        
        # 构建请求参数
        params = {
            'mv': data.get('mv'),
            'custom': data.get('custom'),
            'instrumental': data.get('instrumental', False),
            'isStorage': data.get('isStorage', True),
        }
        
        # 可选参数
        optional_fields = [
            'gpt_description_prompt', 'prompt', 'title', 'tags',
            'negative_tags', 'style_weight', 'weirdness_constraint',
            'auto_lyrics', 'vocal_gender'
        ]
        
        for field in optional_fields:
            if field in data and data[field] is not None:
                params[field] = data[field]
        
        logger.info(f'生成音乐请求: {params}')
        
        # 调用 API
        callback_url = build_callback_url()
        response = api_client.generate_music(params, callback_url=callback_url)
        
        if response.get('status') == 'SUCCESS':
            job_id = response['data']['jobId']
            # 保存任务到本地
            task_manager.create_task(job_id, params)
            logger.info(f'任务已创建: {job_id}')
        
        return jsonify(response)
    
    except Exception as e:
        logger.error(f'生成音乐错误: {str(e)}', exc_info=True)
        return jsonify({
            'status': 'ERROR',
            'message': f'服务器错误: {str(e)}'
        }), 500

# 查询任务
@app.route('/api/task/<job_id>', methods=['GET'])
def get_task(job_id):
    """
    查询单个任务
    """
    try:
        # 先从本地数据库查询
        local_task = task_manager.get_task(job_id)
        
        if local_task:
            # 如果本地任务已完成或失败，直接返回
            if local_task.get('status') in ['SUCCESS', 'ERROR']:
                return jsonify({
                    'status': 'SUCCESS',
                    'data': local_task
                })
        
        # 从 API 查询最新状态
        response = api_client.fetch_task(job_id)
        
        if response.get('status') == 'SUCCESS':
            # 更新本地数据库
            data = response.get('data', {})
            task_manager.update_task(job_id, {
                'status': 'SUCCESS',
                'progress': data.get('progress', '100%'),
                'data': data
            })
            
            # 返回更新后的任务
            local_task = task_manager.get_task(job_id)
            return jsonify({
                'status': 'SUCCESS',
                'data': local_task
            })
        else:
            return jsonify(response), 400
    
    except Exception as e:
        logger.error(f'查询任务错误: {str(e)}', exc_info=True)
        return jsonify({
            'status': 'ERROR',
            'message': f'查询失败: {str(e)}'
        }), 500

# 获取所有任务
@app.route('/api/tasks', methods=['GET'])
def get_tasks():
    """
    获取所有任务
    """
    try:
        tasks = task_manager.get_all_tasks(limit=100)
        return jsonify({
            'status': 'SUCCESS',
            'data': tasks
        })
    except Exception as e:
        logger.error(f'获取任务列表错误: {str(e)}', exc_info=True)
        return jsonify({
            'status': 'ERROR',
            'message': f'获取失败: {str(e)}'
        }), 500

# 生成歌词
@app.route('/api/generate-lyrics', methods=['POST'])
def generate_lyrics():
    """
    生成歌词 API
    
    Body:
    {
        "prompt": "..."
    }
    """
    try:
        data = request.get_json()
        
        if not data or 'prompt' not in data:
            return jsonify({
                'status': 'ERROR',
                'message': '缺少必需参数: prompt'
            }), 400
        
        prompt = data.get('prompt')
        
        logger.info(f'生成歌词请求: {prompt}')
        
        # 调用 API
        callback_url = build_callback_url()
        response = api_client.generate_lyrics(prompt, callback_url=callback_url)
        
        if response.get('status') == 'SUCCESS':
            job_id = response['data']['jobId']
            # 保存任务到本地
            task_manager.create_task(job_id, {'prompt': prompt, 'type': 'lyrics'})
            logger.info(f'歌词任务已创建: {job_id}')
        
        return jsonify(response)
    
    except Exception as e:
        logger.error(f'生成歌词错误: {str(e)}', exc_info=True)
        return jsonify({
            'status': 'ERROR',
            'message': f'服务器错误: {str(e)}'
        }), 500

# 异步回调
@app.route('/api/callback', methods=['POST'])
def handle_callback():
    """
    处理 TTAPI 的异步回调
    """
    try:
        data = request.get_json()
        job_id = data.get('jobId')
        
        if not job_id:
            logger.warning('收到无效回调: 缺少 jobId')
            return jsonify({
                'status': 'ERROR',
                'message': '缺少 jobId'
            }), 400
        
        logger.info(f'收到回调: {job_id}')
        
        # 处理回调
        callback_handler = get_callback_handler()
        if callback_handler:
            callback_handler.handle_callback(job_id, data)
        
        return jsonify({
            'status': 'SUCCESS',
            'message': '回调已处理'
        })
    
    except Exception as e:
        logger.error(f'处理回调错误: {str(e)}', exc_info=True)
        return jsonify({
            'status': 'ERROR',
            'message': f'处理失败: {str(e)}'
        }), 500

# 错误处理
@app.errorhandler(404)
def not_found(error):
    return jsonify({
        'status': 'ERROR',
        'message': '未找到资源'
    }), 404

@app.errorhandler(500)
def internal_error(error):
    logger.error(f'内部服务器错误: {str(error)}', exc_info=True)
    return jsonify({
        'status': 'ERROR',
        'message': '内部服务器错误'
    }), 500

# ============ 启动 ============

if __name__ == '__main__':
    logger.info(f'启动后端服务器: {HOST}:{PORT}')
    logger.info(f'DEBUG 模式: {DEBUG}')
    app.run(host=HOST, port=PORT, debug=DEBUG)
