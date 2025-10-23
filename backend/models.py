import json
import os
from datetime import datetime
from config import DB_PATH

class TaskManager:
    """任务管理器 - 负责持久化存储和查询任务"""
    
    def __init__(self):
        self.db_path = DB_PATH
        self._ensure_db_exists()
    
    def _ensure_db_exists(self):
        """确保数据库文件存在"""
        os.makedirs(os.path.dirname(self.db_path) or '.', exist_ok=True)
        if not os.path.exists(self.db_path):
            with open(self.db_path, 'w', encoding='utf-8') as f:
                json.dump([], f, ensure_ascii=False, indent=2)
    
    def _load_tasks(self):
        """从文件加载所有任务"""
        try:
            with open(self.db_path, 'r', encoding='utf-8') as f:
                return json.load(f)
        except (json.JSONDecodeError, FileNotFoundError):
            return []
    
    def _save_tasks(self, tasks):
        """保存任务到文件"""
        with open(self.db_path, 'w', encoding='utf-8') as f:
            json.dump(tasks, f, ensure_ascii=False, indent=2)
    
    def create_task(self, job_id, params):
        """创建新任务"""
        tasks = self._load_tasks()
        
        task = {
            'jobId': job_id,
            'created_at': datetime.now().isoformat(),
            'params': params,
            'progress': '0%',
            'status': 'PROCESSING',
            'data': None
        }
        
        tasks.append(task)
        self._save_tasks(tasks)
        return task
    
    def update_task(self, job_id, updates):
        """更新任务"""
        tasks = self._load_tasks()
        
        for task in tasks:
            if task['jobId'] == job_id:
                task.update(updates)
                task['updated_at'] = datetime.now().isoformat()
                self._save_tasks(tasks)
                return task
        
        return None
    
    def get_task(self, job_id):
        """获取单个任务"""
        tasks = self._load_tasks()
        
        for task in tasks:
            if task['jobId'] == job_id:
                return task
        
        return None
    
    def get_all_tasks(self, limit=100):
        """获取所有任务"""
        tasks = self._load_tasks()
        return tasks[-limit:]  # 返回最后 N 个任务
    
    def delete_task(self, job_id):
        """删除任务"""
        tasks = self._load_tasks()
        tasks = [t for t in tasks if t['jobId'] != job_id]
        self._save_tasks(tasks)


class Task:
    """单个任务模型"""
    
    def __init__(self, job_id, params):
        self.job_id = job_id
        self.params = params
        self.created_at = datetime.now().isoformat()
        self.updated_at = None
        self.progress = '0%'
        self.status = 'PROCESSING'  # PROCESSING, SUCCESS, ERROR
        self.data = None
        self.error = None
    
    def to_dict(self):
        """转换为字典"""
        return {
            'jobId': self.job_id,
            'created_at': self.created_at,
            'updated_at': self.updated_at,
            'params': self.params,
            'progress': self.progress,
            'status': self.status,
            'data': self.data,
            'error': self.error
        }
