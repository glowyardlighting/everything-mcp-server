#!/usr/bin/env node

/**
 * 直接使用Everything进行搜索和复制
 */

import { spawn } from 'child_process';
import fs from 'fs-extra';
import path from 'path';
import os from 'os';

async function searchWithEverythingDirect() {
  console.log('🔍 使用Everything直接搜索sm25415...\n');

  // 创建桌面文件夹
  const desktopPath = path.join(os.homedir(), 'Desktop');
  const targetFolderName = `SM25415搜索结果_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}`;
  const targetDir = path.join(desktopPath, targetFolderName);

  console.log(`📁 目标文件夹: ${targetDir}`);
  await fs.ensureDir(targetDir);

  // 尝试不同的Everything命令行格式
  const testFormats = [
    {
      name: '格式1: 基本搜索',
      args: ['sm25415'],
      outputFile: 'result1.txt'
    },
    {
      name: '格式2: 带-s参数',
      args: ['-s', 'sm25415'],
      outputFile: 'result2.txt'
    },
    {
      name: '格式3: 带引号',
      args: ['-s', '"sm25415"'],
      outputFile: 'result3.txt'
    },
    {
      name: '格式4: 带-n参数',
      args: ['-s', 'sm25415', '-n', '10'],
      outputFile: 'result4.txt'
    },
    {
      name: '格式5: 带-export-csv',
      args: ['-s', 'sm25415', '-export-csv', '-n', '10'],
      outputFile: 'result5.csv'
    }
  ];

  let foundFiles = [];

  for (const format of testFormats) {
    console.log(`\n测试 ${format.name}...`);
    
    try {
      const result = await runEverythingCommand(format.args, format.outputFile);
      console.log(`✅ 成功: 找到 ${result.length} 个结果`);
      
      if (result.length > 0) {
        console.log('前3个结果:');
        result.slice(0, 3).forEach((file, index) => {
          console.log(`  ${index + 1}. ${file}`);
        });
        
        // 如果找到结果，使用这个格式
        if (foundFiles.length === 0) {
          foundFiles = result;
        }
      }
    } catch (error) {
      console.log(`❌ 失败: ${error.message}`);
    }
  }

  if (foundFiles.length === 0) {
    console.log('\n⚠️  Everything命令行无法正常工作');
    console.log('💡 建议手动在Everything中搜索并复制文件');
    return;
  }

  console.log(`\n📊 总计找到 ${foundFiles.length} 个文件`);

  // 显示找到的文件
  console.log('\n📋 找到的文件:');
  foundFiles.forEach((file, index) => {
    console.log(`   ${index + 1}. ${path.basename(file)}`);
    console.log(`      路径: ${file}`);
  });

  // 复制文件
  console.log('\n3. 复制文件到桌面...');
  let copiedCount = 0;
  let failedCount = 0;

  for (const filePath of foundFiles) {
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

  console.log('\n✨ 任务完成！请检查桌面上的文件夹。');
}

function runEverythingCommand(args, outputFile) {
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
      
      // 如果是CSV格式，解析CSV
      if (outputFile.endsWith('.csv')) {
        const csvLines = lines.filter(line => line.includes(','));
        const results = csvLines.map(line => {
          const parts = line.split(',');
          return parts[0] || line; // 返回第一个字段或整行
        });
        resolve(results);
      } else {
        resolve(lines);
      }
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

// 运行搜索和复制
searchWithEverythingDirect().catch(console.error);
