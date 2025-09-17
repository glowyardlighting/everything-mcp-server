#!/usr/bin/env node

/**
 * 搜索sm25415相关的Excel和图片文件并复制到桌面
 */

import { EverythingClient } from './everything-client.js';
import fs from 'fs-extra';
import path from 'path';
import os from 'os';

async function searchAndCopySM25415() {
  console.log('🔍 搜索sm25415相关文件...\n');

  const client = new EverythingClient();
  
  // 等待客户端初始化
  await new Promise(resolve => setTimeout(resolve, 1000));

  if (!client.isAvailable) {
    console.log('❌ Everything不可用');
    return;
  }

  console.log('✅ Everything可用，开始搜索...\n');

  // 创建桌面文件夹
  const desktopPath = path.join(os.homedir(), 'Desktop');
  const targetFolderName = `SM25415搜索结果_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}`;
  const targetDir = path.join(desktopPath, targetFolderName);

  console.log(`📁 目标文件夹: ${targetDir}`);
  await fs.ensureDir(targetDir);

  let excelResults = [];
  let imageResults = [];

  // 搜索Excel文件
  console.log('\n1. 搜索Excel文件...');
  try {
    console.log('   ⏳ 搜索包含sm25415的Excel文件...');
    excelResults = await client.search('sm25415 ext:xlsx;xls', { 
      maxResults: 100,
      includeFolders: false,
      includeFiles: true,
      timeout: 30000
    });
    
    console.log(`   ✅ 找到 ${excelResults.length} 个Excel文件`);
    
    if (excelResults.length > 0) {
      console.log('   📋 Excel文件列表:');
      excelResults.forEach((result, index) => {
        console.log(`      ${index + 1}. ${result.Name}`);
        console.log(`         路径: ${result.FullPath}`);
        console.log(`         大小: ${formatFileSize(result.Size)}`);
      });
    }
  } catch (error) {
    console.log(`   ❌ Excel搜索失败: ${error.message}`);
  }

  // 搜索图片文件
  console.log('\n2. 搜索图片文件...');
  try {
    console.log('   ⏳ 搜索包含sm25415的图片文件...');
    imageResults = await client.search('sm25415 ext:jpg;jpeg;png;gif;bmp;tiff;webp', { 
      maxResults: 100,
      includeFolders: false,
      includeFiles: true,
      timeout: 30000
    });
    
    console.log(`   ✅ 找到 ${imageResults.length} 个图片文件`);
    
    if (imageResults.length > 0) {
      console.log('   🖼️  图片文件列表:');
      imageResults.forEach((result, index) => {
        console.log(`      ${index + 1}. ${result.Name}`);
        console.log(`         路径: ${result.FullPath}`);
        console.log(`         大小: ${formatFileSize(result.Size)}`);
      });
    }
  } catch (error) {
    console.log(`   ❌ 图片搜索失败: ${error.message}`);
  }

  // 合并所有结果
  const allResults = [...excelResults, ...imageResults];
  
  if (allResults.length === 0) {
    console.log('\n⚠️  没有找到相关文件');
    return;
  }

  console.log(`\n📊 总计找到 ${allResults.length} 个文件`);

  // 复制文件
  console.log('\n3. 复制文件到桌面...');
  try {
    console.log('   ⏳ 正在复制文件...');
    
    const copyResults = await client.copySearchResults(
      allResults,
      targetDir,
      {
        preserveStructure: false, // 不保持目录结构，直接放在目标文件夹
        includeFolders: false,
        maxFiles: 200
      }
    );

    console.log('\n🎉 复制完成！');
    console.log(`📁 目标文件夹: ${targetDir}`);
    console.log(`📊 复制统计:`);
    console.log(`   - 总文件数: ${copyResults.total}`);
    console.log(`   - 成功复制: ${copyResults.copied}`);
    console.log(`   - 复制失败: ${copyResults.failed}`);

    if (copyResults.copiedFiles.length > 0) {
      console.log('\n📋 复制的文件:');
      copyResults.copiedFiles.forEach((file, index) => {
        console.log(`   ${index + 1}. ${path.basename(file.original)}`);
      });
    }

    if (copyResults.errors.length > 0) {
      console.log('\n⚠️  错误信息:');
      copyResults.errors.forEach((error, index) => {
        console.log(`   ${index + 1}. ${error}`);
      });
    }

  } catch (error) {
    console.log(`❌ 复制失败: ${error.message}`);
  }

  console.log('\n✨ 任务完成！请检查桌面上的文件夹。');
}

function formatFileSize(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// 运行搜索和复制
searchAndCopySM25415().catch(console.error);
