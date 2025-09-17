#!/usr/bin/env node

/**
 * 测试Everything的最简单方式
 */

import { spawn } from 'child_process';
import fs from 'fs-extra';
import path from 'path';
import os from 'os';

async function testEverythingSimple() {
  console.log('🔍 测试Everything搜索...\n');

  // 创建桌面文件夹
  const desktopPath = path.join(os.homedir(), 'Desktop');
  const targetFolderName = `SM25415搜索结果_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}`;
  const targetDir = path.join(desktopPath, targetFolderName);

  console.log(`📁 目标文件夹: ${targetDir}`);
  await fs.ensureDir(targetDir);

  // 尝试不同的Everything命令行格式
  const testFormats = [
    {
      name: '格式1: 直接搜索',
      args: ['sm25415']
    },
    {
      name: '格式2: 带引号搜索',
      args: ['"sm25415"']
    },
    {
      name: '格式3: 使用-s参数',
      args: ['-s', 'sm25415']
    },
    {
      name: '格式4: 使用-search参数',
      args: ['-search', 'sm25415']
    },
    {
      name: '格式5: 带输出重定向',
      args: ['sm25415', '>', 'output.txt']
    }
  ];

  for (const format of testFormats) {
    console.log(`\n测试 ${format.name}:`);
    console.log(`命令: D:\\Everything\\Everything.exe ${format.args.join(' ')}`);
    
    try {
      const result = await runEverythingCommand(format.args);
      console.log(`✅ 成功: 找到 ${result.length} 个结果`);
      if (result.length > 0) {
        console.log('前3个结果:');
        result.slice(0, 3).forEach((file, index) => {
          console.log(`  ${index + 1}. ${file}`);
        });
      }
    } catch (error) {
      console.log(`❌ 失败: ${error.message}`);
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
      console.log(`📄 收到数据: ${data.length} 字节`);
    });

    process.stderr.on('data', (data) => {
      errorOutput += data.toString();
      console.log(`⚠️  错误输出: ${data.toString()}`);
    });

    process.on('close', (code) => {
      console.log(`🔚 进程结束，退出代码: ${code}`);
      if (errorOutput) {
        console.log(`错误详情: ${errorOutput}`);
      }
      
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
      console.log('⏰ 命令超时，终止进程');
      process.kill();
      reject(new Error('Command timeout'));
    }, 10000);
  });
}

testEverythingSimple().catch(console.error);
