import { EverythingClient } from './everything-client.js';

async function testMCPConnection() {
  console.log('🔍 测试MCP连接...');
  
  const client = new EverythingClient();
  
  if (!client.isAvailable) {
    console.log('❌ Everything客户端不可用');
    return;
  }
  
  console.log('✅ Everything客户端可用');
  
  try {
    // 测试搜索
    const results = await client.search('test', { maxResults: 5 });
    console.log(`✅ 搜索测试成功，找到 ${results.length} 个结果`);
    
    if (results.length > 0) {
      console.log('前3个结果：');
      results.slice(0, 3).forEach((result, index) => {
        console.log(`${index + 1}. ${result.Name} - ${result.FullPath}`);
      });
    }
    
  } catch (error) {
    console.log(`❌ 搜索测试失败: ${error.message}`);
  }
}

testMCPConnection();
