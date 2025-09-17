import { EverythingClient } from './everything-client.js';
import fs from 'fs-extra';
import path from 'path';

async function searchAndCopySM25549() {
  console.log('🚀 开始搜索SM25549并复制到桌面...\n');

  const client = new EverythingClient();
  
  // 等待ES工具检查完成
  await new Promise(resolve => setTimeout(resolve, 1000));

  try {
    console.log('📋 搜索SM25549相关文件...');
    const results = await client.search('sm25549', {
      maxResults: 50,
      includeFolders: false,
      includeFiles: true
    });

    console.log(`\n✅ 搜索完成！找到 ${results.length} 个结果：\n`);
    
    // 显示前10个结果
    results.slice(0, 10).forEach((result, index) => {
      console.log(`${index + 1}. ${result.Name}`);
      console.log(`   路径: ${result.FullPath}`);
      console.log(`   存在: ${fs.existsSync(result.FullPath)}`);
      console.log('');
    });

    // 创建桌面文件夹
    const desktopPath = path.join(process.env.USERPROFILE, 'Desktop');
    const folderName = `SM25549搜索结果_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}`;
    const targetDir = path.join(desktopPath, folderName);
    
    await fs.ensureDir(targetDir);
    console.log(`📁 创建目标文件夹: ${targetDir}`);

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
      console.log('\n📁 开始复制文件...');
      const copyResult = await client.copySearchResults(existingFiles, targetDir, {
        maxFiles: existingFiles.length,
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

      console.log(`\n🎉 完成！所有文件已复制到: ${targetDir}`);
    } else {
      console.log('\n❌ 没有找到存在的文件');
    }

  } catch (error) {
    console.error('❌ 操作失败:', error.message);
  }
}

// 运行搜索和复制
searchAndCopySM25549().catch(console.error);
