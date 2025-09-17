import { EverythingClient } from './everything-client.js';

console.log('🔍 测试Everything客户端...');

const client = new EverythingClient();
console.log('ES工具可用性:', client.isAvailable);

if (client.isAvailable) {
  try {
    console.log('开始搜索SM25005...');
    const results = await client.search('SM25005', { maxResults: 10 });
    console.log(`找到 ${results.length} 个结果:`);
    
    results.forEach((result, index) => {
      console.log(`${index + 1}. ${result.Name} - ${result.FullPath}`);
    });
  } catch (error) {
    console.error('搜索失败:', error.message);
  }
} else {
  console.log('ES工具不可用');
}
