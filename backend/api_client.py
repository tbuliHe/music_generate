import requests
import json
from config import TTAPI_KEY, TTAPI_BASE_URL

class TTAPIClient:
    """TTAPI Suno API 客户端"""
    
    def __init__(self, api_key=None):
        self.api_key = api_key or TTAPI_KEY
        self.base_url = TTAPI_BASE_URL
        self.headers = {
            'Content-Type': 'application/json',
            'TT-API-KEY': self.api_key
        }
    
    def generate_music(self, params, callback_url=None):
        """
        生成音乐
        
        Args:
            params: 包含生成参数的字典
            callback_url: 异步回调地址
        
        Returns:
            包含 jobId 的响应
        """
        if callback_url:
            params['hookUrl'] = callback_url
        
        try:
            response = requests.post(
                f'{self.base_url}/music',
                json=params,
                headers=self.headers,
                timeout=30
            )
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            return {
                'status': 'ERROR',
                'message': f'请求失败: {str(e)}'
            }
    
    def generate_lyrics(self, prompt, callback_url=None):
        """
        生成歌词
        
        Args:
            prompt: 提示词
            callback_url: 异步回调地址
        
        Returns:
            包含 jobId 的响应
        """
        data = {'prompt': prompt}
        if callback_url:
            data['hookUrl'] = callback_url
        
        try:
            response = requests.post(
                f'{self.base_url}/lyrics',
                json=data,
                headers=self.headers,
                timeout=30
            )
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            return {
                'status': 'ERROR',
                'message': f'请求失败: {str(e)}'
            }
    
    def fetch_task(self, job_id):
        """
        查询任务结果
        
        Args:
            job_id: 任务 ID
        
        Returns:
            任务结果
        """
        try:
            response = requests.get(
                f'{self.base_url}/fetch',
                params={'jobId': job_id},
                headers=self.headers,
                timeout=30
            )
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            return {
                'status': 'ERROR',
                'message': f'请求失败: {str(e)}'
            }
    
    def upload_audio(self, audio_url, is_async=False, callback_url=None):
        """
        上传音频
        
        Args:
            audio_url: 音频地址
            is_async: 是否异步
            callback_url: 异步回调地址
        
        Returns:
            包含 music_id 的响应
        """
        data = {
            'audio_url': audio_url,
            'is_async': is_async
        }
        if callback_url:
            data['hookUrl'] = callback_url
        
        try:
            response = requests.post(
                f'{self.base_url}/upload',
                json=data,
                headers=self.headers,
                timeout=30
            )
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            return {
                'status': 'ERROR',
                'message': f'请求失败: {str(e)}'
            }
