#!/usr/bin/env node

/**
 * 使用Everything IPC进行搜索和复制
 */

import { spawn } from 'child_process';
import fs from 'fs-extra';
import path from 'path';
import os from 'os';

async function searchWithEverythingIPC() {
  console.log('🔍 使用Everything IPC搜索sm25415...\n');

  // 创建桌面文件夹
  const desktopPath = path.join(os.homedir(), 'Desktop');
  const targetFolderName = `SM25415搜索结果_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}`;
  const targetDir = path.join(desktopPath, targetFolderName);

  console.log(`📁 目标文件夹: ${targetDir}`);
  await fs.ensureDir(targetDir);

  // 尝试使用Everything的IPC方式
  console.log('🚀 启动Everything服务...');
  
  try {
    // 启动Everything服务
    const everythingProcess = spawn('D:\\Everything\\Everything.exe', ['-startup'], {
      stdio: 'ignore',
      detached: true
    });

    // 等待Everything服务启动
    await new Promise(resolve => setTimeout(resolve, 5000));

    console.log('✅ Everything服务已启动');

    // 使用IPC搜索
    console.log('🔍 使用IPC搜索sm25415...');
    const searchResults = await searchWithIPC('sm25415', 100);

    if (searchResults.length === 0) {
      console.log('⚠️  没有找到相关文件');
      return;
    }

    console.log(`✅ 找到 ${searchResults.length} 个文件`);

    // 显示找到的文件
    console.log('\n📋 找到的文件:');
    searchResults.forEach((file, index) => {
      console.log(`   ${index + 1}. ${path.basename(file)}`);
      console.log(`      路径: ${file}`);
    });

    // 复制文件
    console.log('\n3. 复制文件到桌面...');
    let copiedCount = 0;
    let failedCount = 0;

    for (const filePath of searchResults) {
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

  } catch (error) {
    console.log(`❌ 错误: ${error.message}`);
  }

  console.log('\n✨ 任务完成！请检查桌面上的文件夹。');
}

function searchWithIPC(query, maxResults) {
  return new Promise((resolve, reject) => {
    // 使用Everything的IPC方式搜索
    const args = [
      '-ipc',
      '-search', query,
      '-max-results', maxResults.toString(),
      '-export-csv'
    ];

    console.log('Everything IPC命令:', 'D:\\Everything\\Everything.exe', args.join(' '));

    const process = spawn('D:\\Everything\\Everything.exe', args, {
      stdio: ['pipe', 'pipe', 'pipe'],
      shell: true
    });

    let output = '';
    let errorOutput = '';

    process.stdout.on('data', (data) => {
      output += data.toString();
      console.log('📄 收到数据:', data.length, '字节');
    });

    process.stderr.on('data', (data) => {
      errorOutput += data.toString();
      console.log('⚠️  错误输出:', data.toString());
    });

    process.on('close', (code) => {
      console.log(`🔚 进程结束，退出代码: ${code}`);
      
      if (code !== 0) {
        reject(new Error(`Process exited with code ${code}: ${errorOutput}`));
        return;
      }

      // 解析CSV输出
      const lines = output.trim().split('\n').filter(line => line.trim());
      const results = [];

      for (const line of lines) {
        if (line.includes(',')) {
          const parts = line.split(',');
          if (parts.length >= 2) {
            const fileName = parts[0].trim();
            const filePath = parts[1].trim();
            if (fileName && filePath) {
              results.push(path.join(filePath, fileName));
            }
          }
        } else if (line.includes('\\')) {
          // 直接是文件路径
          results.push(line.trim());
        }
      }

      resolve(results);
    });

    process.on('error', (error) => {
      reject(new Error(`Failed to start process: ${error.message}`));
    });

    // 设置超时
    setTimeout(() => {
      console.log('⏰ 命令超时，终止进程');
      process.kill();
      reject(new Error('Command timeout'));
    }, 30000);
  });
}

// 运行搜索和复制
searchWithEverythingIPC().catch(console.error);
