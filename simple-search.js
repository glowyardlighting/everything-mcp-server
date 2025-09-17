#!/usr/bin/env node

/**
 * 简单的Everything搜索测试
 */

import { spawn } from 'child_process';
import fs from 'fs-extra';
import path from 'path';
import os from 'os';

async function simpleSearch() {
  console.log('🔍 简单搜索测试...\n');

  // 创建桌面文件夹
  const desktopPath = path.join(os.homedir(), 'Desktop');
  const targetFolderName = `SM25415搜索结果_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}`;
  const targetDir = path.join(desktopPath, targetFolderName);

  console.log(`📁 目标文件夹: ${targetDir}`);
  await fs.ensureDir(targetDir);

  // 测试不同的Everything命令行参数
  const testCommands = [
    ['sm25415'],
    ['sm25415', '-n', '10'],
    ['sm25415', '-export-csv'],
    ['sm25415', '-n', '10', '-export-csv'],
    ['sm25415', '-n', '10', '-export-csv', '-no-folders']
  ];

  for (let i = 0; i < testCommands.length; i++) {
    const cmd = testCommands[i];
    console.log(`\n${i + 1}. 测试命令: D:\\Everything\\Everything.exe ${cmd.join(' ')}`);
    
    try {
      const result = await runEverythingCommand(cmd);
      console.log(`   结果: ${result.length} 个文件`);
      if (result.length > 0) {
        console.log('   前3个结果:');
        result.slice(0, 3).forEach((file, index) => {
          console.log(`     ${index + 1}. ${file}`);
        });
      }
    } catch (error) {
      console.log(`   错误: ${error.message}`);
    }
  }

  console.log('\n✨ 测试完成！');
}

function runEverythingCommand(args) {
  return new Promise((resolve, reject) => {
    const process = spawn('D:\\Everything\\Everything.exe', args, {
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
        reject(new Error(`Process exited with code ${code}: ${errorOutput}`));
        return;
      }

      // 解析输出
      const lines = output.trim().split('\n').filter(line => line.trim());
      resolve(lines);
    });

    process.on('error', (error) => {
      reject(new Error(`Failed to start process: ${error.message}`));
    });

    // 设置超时
    setTimeout(() => {
      process.kill();
      reject(new Error('Command timeout'));
    }, 10000);
  });
}

simpleSearch().catch(console.error);
