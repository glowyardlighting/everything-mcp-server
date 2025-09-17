import { EverythingClient } from './everything-client.js';
import fs from 'fs-extra';
import path from 'path';

async function testESSearch() {
  console.log('🚀 开始测试ES工具搜索功能...\n');

  const client = new EverythingClient();
  
  // 等待ES工具检查完成
  await new Promise(resolve => setTimeout(resolve, 1000));

  try {
    console.log('📋 测试搜索SM25415相关文件...');
    const results = await client.search('sm25415', {
      maxResults: 20,
      includeFolders: true,
      includeFiles: true
    });

    console.log(`\n✅ 搜索完成！找到 ${results.length} 个结果：\n`);
    
    results.forEach((result, index) => {
      console.log(`${index + 1}. ${result.Name}`);
      console.log(`   路径: ${result.FullPath}`);
      console.log(`   类型: ${result.IsFile ? '文件' : '文件夹'}\n`);
    });

    // 测试复制功能
    if (results.length > 0) {
      console.log('📁 测试复制功能...');
      const targetDir = path.join(process.cwd(), 'SM25415_ES_搜索结果');
      
      const copyResult = await client.copySearchResults(results, targetDir, {
        maxFiles: 10,
        includeFolders: false
      });

      console.log(`\n📊 复制结果统计：`);
      console.log(`   总数: ${copyResult.total}`);
      console.log(`   成功: ${copyResult.copied}`);
      console.log(`   失败: ${copyResult.failed}`);
      
      if (copyResult.errors.length > 0) {
        console.log(`\n❌ 错误信息：`);
        copyResult.errors.forEach(error => console.log(`   - ${error}`));
      }

      if (copyResult.copiedFiles.length > 0) {
        console.log(`\n✅ 成功复制的文件：`);
        copyResult.copiedFiles.forEach(file => {
          console.log(`   - ${file.original} -> ${file.copied}`);
        });
      }
    }

  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

// 运行测试
testESSearch().catch(console.error);
