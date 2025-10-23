from flask import request, current_app
from models import TaskManager
import json

class CallbackHandler:
    """异步回调处理器"""
    
    def __init__(self, task_manager):
        self.task_manager = task_manager
    
    def handle_callback(self, job_id, data):
        """
        处理异步回调
        
        Args:
            job_id: 任务ID
            data: 回调数据
        """
        try:
            # 更新任务状态
            if data.get('status') == 'SUCCESS':
                self.task_manager.update_task(job_id, {
                    'status': 'SUCCESS',
                    'progress': data.get('progress', '100%'),
                    'data': data.get('data')
                })
            else:
                self.task_manager.update_task(job_id, {
                    'status': 'ERROR',
                    'error': data.get('message', 'Unknown error'),
                    'progress': data.get('progress', '0%')
                })
            
            return True
        except Exception as e:
            current_app.logger.error(f'Callback handling error: {str(e)}')
            return False

# 创建全局回调处理器
callback_handler = None

def init_callback_handler(task_manager):
    """初始化回调处理器"""
    global callback_handler
    callback_handler = CallbackHandler(task_manager)
    return callback_handler

def get_callback_handler():
    """获取回调处理器"""
    global callback_handler
    return callback_handler
