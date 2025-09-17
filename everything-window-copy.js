#!/usr/bin/env node

/**
 * 使用Everything窗口进行搜索和复制，不依赖命令行
 */

import { spawn } from 'child_process';
import fs from 'fs-extra';
import path from 'path';
import os from 'os';

async function searchWithEverythingWindow() {
  console.log('🔍 使用Everything窗口搜索sm25415...\n');

  // 创建桌面文件夹
  const desktopPath = path.join(os.homedir(), 'Desktop');
  const targetFolderName = `SM25415搜索结果_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}`;
  const targetDir = path.join(desktopPath, targetFolderName);

  console.log(`📁 目标文件夹: ${targetDir}`);
  await fs.ensureDir(targetDir);

  // 启动Everything并等待
  console.log('🚀 启动Everything...');
  const everythingProcess = spawn('D:\\Everything\\Everything.exe', [], {
    stdio: 'ignore',
    detached: true
  });

  // 等待Everything启动
  await new Promise(resolve => setTimeout(resolve, 3000));

  console.log('✅ Everything已启动');
  console.log('📝 请在Everything窗口中搜索"sm25415"');
  console.log('📋 然后选择所有结果并复制到剪贴板');
  console.log('⏳ 等待30秒让您完成操作...');

  // 等待用户操作
  await new Promise(resolve => setTimeout(resolve, 30000));

  console.log('\n🔍 正在检查剪贴板内容...');
  
  try {
    // 尝试从剪贴板获取文件路径
    const clipboardContent = await getClipboardContent();
    
    if (clipboardContent && clipboardContent.length > 0) {
      console.log(`✅ 从剪贴板获取到 ${clipboardContent.length} 个文件路径`);
      
      // 复制文件
      let copiedCount = 0;
      let failedCount = 0;

      for (const filePath of clipboardContent) {
        try {
          if (await fs.pathExists(filePath)) {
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
          }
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

    } else {
      console.log('⚠️  剪贴板中没有找到文件路径');
      console.log('💡 请确保在Everything中选择了文件并复制到剪贴板');
    }
  } catch (error) {
    console.log(`❌ 处理剪贴板内容失败: ${error.message}`);
  }

  console.log('\n✨ 任务完成！请检查桌面上的文件夹。');
}

function getClipboardContent() {
  return new Promise((resolve, reject) => {
    const process = spawn('powershell', ['-Command', 'Get-Clipboard'], {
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

      // 解析剪贴板内容，提取文件路径
      const lines = output.trim().split('\n')
        .filter(line => line.trim())
        .map(line => line.trim())
        .filter(line => {
          // 检查是否是有效的文件路径
          return line.includes('\\') && (line.includes('.') || line.endsWith('\\'));
        });

      resolve(lines);
    });

    process.on('error', (error) => {
      reject(new Error(`Failed to start PowerShell: ${error.message}`));
    });

    // 设置超时
    setTimeout(() => {
      process.kill();
      reject(new Error('PowerShell command timeout'));
    }, 10000);
  });
}

// 运行搜索和复制
searchWithEverythingWindow().catch(console.error);
