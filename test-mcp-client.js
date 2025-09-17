import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { spawn } from 'child_process';

async function testMCPClient() {
  console.log('🚀 开始测试MCP客户端...\n');

  try {
    // 启动MCP服务器
    const serverProcess = spawn('node', ['server.js'], {
      stdio: ['pipe', 'pipe', 'pipe']
    });

    // 创建客户端传输
    const transport = new StdioClientTransport({
      reader: serverProcess.stdout,
      writer: serverProcess.stdin
    });

    // 创建MCP客户端
    const client = new Client({
      name: 'test-client',
      version: '1.0.0'
    }, {
      capabilities: {}
    });

    // 连接到服务器
    await client.connect(transport);
    console.log('✅ 已连接到MCP服务器');

    // 列出可用工具
    const tools = await client.listTools();
    console.log('\n📋 可用工具：');
    tools.tools.forEach(tool => {
      console.log(`   - ${tool.name}: ${tool.description}`);
    });

    // 测试搜索功能
    console.log('\n🔍 测试搜索功能...');
    const searchResult = await client.callTool('search_files', {
      query: 'sm25415',
      maxResults: 5,
      includeFiles: true,
      includeFolders: false
    });

    console.log(`\n✅ 搜索完成！找到 ${searchResult.content.length} 个结果：`);
    searchResult.content.forEach((result, index) => {
      console.log(`   ${index + 1}. ${result.name}`);
    });

    // 测试创建文件夹功能
    console.log('\n📁 测试创建文件夹功能...');
    const folderResult = await client.callTool('create_search_folder', {
      searchQuery: 'sm25415',
      basePath: 'C:\\Users\\admin\\Desktop'
    });

    console.log(`✅ 文件夹创建结果: ${folderResult.content}`);

    // 关闭连接
    await client.close();
    serverProcess.kill();
    console.log('\n✅ 测试完成！');

  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

// 运行测试
testMCPClient().catch(console.error);
