#!/usr/bin/env node

/**
 * 复制sm25415相关文件到桌面
 */

import { spawn } from 'child_process';
import fs from 'fs-extra';
import path from 'path';
import os from 'os';

async function copySM25415Files() {
  console.log('🔍 搜索并复制sm25415相关文件...\n');

  // 创建桌面文件夹
  const desktopPath = path.join(os.homedir(), 'Desktop');
  const targetFolderName = `SM25415搜索结果_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}`;
  const targetDir = path.join(desktopPath, targetFolderName);

  console.log(`📁 目标文件夹: ${targetDir}`);
  await fs.ensureDir(targetDir);

  // 使用PowerShell搜索文件
  console.log('\n1. 搜索sm25415相关文件...');
  const foundFiles = await searchFilesWithPowerShell();
  
  console.log(`✅ 找到 ${foundFiles.length} 个文件`);

  if (foundFiles.length === 0) {
    console.log('\n⚠️  没有找到相关文件');
    return;
  }

  // 显示找到的文件
  console.log('\n📋 找到的文件:');
  foundFiles.forEach((file, index) => {
    console.log(`   ${index + 1}. ${path.basename(file)}`);
    console.log(`      路径: ${file}`);
  });

  // 复制文件
  console.log('\n2. 复制文件到桌面...');
  let copiedCount = 0;
  let failedCount = 0;

  for (const filePath of foundFiles) {
    try {
      const fileName = path.basename(filePath);
      const targetPath = path.join(targetDir, fileName);
      
      // 如果文件已存在，添加序号
      let finalTargetPath = targetPath;
      let counter = 1;
      while (await fs.pathExists(finalTargetPath)) {
        const ext = path.extname(fileName);
        const name = path.basename(fileName, ext);
        finalTargetPath = path.join(targetDir, `${name}_${counter}${ext}`);
        counter++;
      }

      await fs.copy(filePath, finalTargetPath);
      console.log(`   ✅ 复制: ${fileName}`);
      copiedCount++;
    } catch (error) {
      console.log(`   ❌ 复制失败: ${path.basename(filePath)} - ${error.message}`);
      failedCount++;
    }
  }

  console.log('\n🎉 复制完成！');
  console.log(`📁 目标文件夹: ${targetDir}`);
  console.log(`📊 复制统计:`);
  console.log(`   - 成功复制: ${copiedCount}`);
  console.log(`   - 复制失败: ${failedCount}`);

  console.log('\n✨ 任务完成！请检查桌面上的文件夹。');
}

function searchFilesWithPowerShell() {
  return new Promise((resolve, reject) => {
    const command = 'Get-ChildItem -Path C:\\ -Recurse -Name "*sm25415*" -ErrorAction SilentlyContinue';
    
    const process = spawn('powershell', ['-Command', command], {
      stdio: ['pipe', 'pipe', 'pipe'],
      shell: true
    });

    let output = '';
    let errorOutput = '';

    process.stdout.on('data', (data) => {
      output += data.toString();
    });

    process.stderr.on('data', (data) => {
      errorOutput += data.toString();
    });

    process.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`PowerShell exited with code ${code}: ${errorOutput}`));
        return;
      }

      // 解析输出
      const lines = output.trim().split('\n')
        .filter(line => line.trim())
        .map(line => line.trim())
        .map(line => path.join('C:\\', line)); // 转换为完整路径

      resolve(lines);
    });

    process.on('error', (error) => {
      reject(new Error(`Failed to start PowerShell: ${error.message}`));
    });

    // 设置超时
    setTimeout(() => {
      process.kill();
      reject(new Error('PowerShell command timeout'));
    }, 60000); // 60秒超时
  });
}

// 运行搜索和复制
copySM25415Files().catch(console.error);
