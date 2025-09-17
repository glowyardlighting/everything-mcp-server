import { EverythingClient } from './everything-client.js';
import fs from 'fs-extra';
import path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

async function searchAndCopy251054() {
  console.log('🚀 开始搜索251054并复制到桌面...\n');

  const client = new EverythingClient();
  
  // 等待ES工具检查完成
  await new Promise(resolve => setTimeout(resolve, 1000));

  try {
    console.log('📋 搜索251054相关文件...');
    const results = await client.search('251054', {
      maxResults: 50,
      includeFolders: false,
      includeFiles: true
    });

    console.log(`\n✅ 搜索完成！找到 ${results.length} 个结果：\n`);
    
    // 显示前10个结果
    results.slice(0, 10).forEach((result, index) => {
      console.log(`${index + 1}. ${result.Name}`);
      console.log(`   路径: ${result.FullPath}`);
      console.log('');
    });

    // 创建桌面文件夹
    const desktopPath = path.join(process.env.USERPROFILE, 'Desktop');
    const folderName = `251054搜索结果_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}`;
    const targetDir = path.join(desktopPath, folderName);
    
    await fs.ensureDir(targetDir);
    console.log(`📁 创建目标文件夹: ${targetDir}`);

    let copiedCount = 0;
    let failedCount = 0;

    // 使用PowerShell来处理中文路径问题
    for (const result of results) {
      try {
        const fullPath = result.FullPath;
        console.log(`\n🔍 尝试复制: ${path.basename(fullPath)}`);
        
        // 使用PowerShell的Copy-Item来处理中文路径
        const escapedPath = fullPath.replace(/'/g, "''"); // 转义单引号
        const escapedTarget = targetDir.replace(/'/g, "''");
        
        const command = `powershell -Command "if (Test-Path '${escapedPath}') { Copy-Item '${escapedPath}' '${escapedTarget}' -Force; Write-Host 'SUCCESS: ${path.basename(fullPath)}' } else { Write-Host 'NOT_FOUND: ${path.basename(fullPath)}' }"`;
        
        const { stdout, stderr } = await execAsync(command);
        
        if (stdout.includes('SUCCESS:')) {
          console.log(`✅ 成功复制: ${path.basename(fullPath)}`);
          copiedCount++;
        } else if (stdout.includes('NOT_FOUND:')) {
          console.log(`❌ 文件不存在: ${path.basename(fullPath)}`);
          failedCount++;
        } else {
          console.log(`⚠️ 复制失败: ${path.basename(fullPath)} - ${stderr}`);
          failedCount++;
        }
        
      } catch (error) {
        console.log(`❌ 复制错误: ${path.basename(result.FullPath)} - ${error.message}`);
        failedCount++;
      }
    }

    console.log(`\n📊 复制结果统计：`);
    console.log(`   成功: ${copiedCount}`);
    console.log(`   失败: ${failedCount}`);
    console.log(`   总计: ${results.length}`);

    // 显示目标文件夹中的文件
    const copiedFiles = await fs.readdir(targetDir);
    if (copiedFiles.length > 0) {
      console.log(`\n✅ 目标文件夹中的文件：`);
      copiedFiles.forEach(file => {
        console.log(`   - ${file}`);
      });
    }

    console.log(`\n🎉 完成！文件已复制到: ${targetDir}`);

  } catch (error) {
    console.error('❌ 操作失败:', error.message);
  }
}

// 运行搜索和复制
searchAndCopy251054().catch(console.error);
