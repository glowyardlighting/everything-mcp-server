import { EverythingClient } from './everything-client.js';
import fs from 'fs-extra';
import path from 'path';

async function testCopyFiles() {
  console.log('🚀 开始测试文件复制功能...\n');

  const client = new EverythingClient();
  
  // 等待ES工具检查完成
  await new Promise(resolve => setTimeout(resolve, 1000));

  try {
    console.log('📋 搜索SM25415相关文件...');
    const results = await client.search('sm25415', {
      maxResults: 10,
      includeFolders: false,
      includeFiles: true
    });

    console.log(`\n✅ 搜索完成！找到 ${results.length} 个结果：\n`);
    
    // 只显示前5个结果
    results.slice(0, 5).forEach((result, index) => {
      console.log(`${index + 1}. ${result.Name}`);
      console.log(`   路径: ${result.FullPath}`);
      console.log(`   存在: ${fs.existsSync(result.FullPath)}`);
      console.log('');
    });

    // 测试复制功能 - 只复制存在的文件
    console.log('📁 测试复制功能...');
    const targetDir = path.join(process.cwd(), 'SM25415_ES_搜索结果');
    
    // 过滤出存在的文件
    const existingFiles = results.filter(result => {
      const exists = fs.existsSync(result.FullPath);
      if (!exists) {
        console.log(`❌ 文件不存在: ${result.FullPath}`);
      }
      return exists;
    });

    console.log(`\n📊 找到 ${existingFiles.length} 个存在的文件`);

    if (existingFiles.length > 0) {
      const copyResult = await client.copySearchResults(existingFiles, targetDir, {
        maxFiles: 5,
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
          console.log(`   - ${path.basename(file.original)} -> ${file.copied}`);
        });
      }
    }

  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

// 运行测试
testCopyFiles().catch(console.error);
