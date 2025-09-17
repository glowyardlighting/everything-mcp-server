#!/usr/bin/env node

/**
 * 简单的Everything测试
 */

import { EverythingClient } from './everything-client.js';

async function simpleTest() {
  console.log('🧪 简单测试 Everything...\n');

  const client = new EverythingClient();
  
  // 等待客户端初始化
  await new Promise(resolve => setTimeout(resolve, 1000));

  console.log('1. 检查Everything状态...');
  if (client.isAvailable) {
    console.log('✅ Everything 可用');
    console.log(`   路径: ${client.everythingPath}`);
  } else {
    console.log('❌ Everything 不可用');
    return;
  }

  console.log('\n2. 测试简单搜索...');
  try {
    console.log('   搜索 notepad.exe...');
    console.log('   ⏳ 正在搜索，请稍候...');
    
    const startTime = Date.now();
    const results = await client.search('notepad.exe', { 
      maxResults: 3,
      timeout: 15000 // 15秒超时
    });
    const endTime = Date.now();
    
    console.log(`✅ 搜索完成！用时: ${endTime - startTime}ms`);
    console.log(`   找到 ${results.length} 个结果`);
    
    if (results.length > 0) {
      results.forEach((result, index) => {
        console.log(`   ${index + 1}. ${result.Name} (${result.FullPath})`);
        console.log(`      大小: ${formatFileSize(result.Size)}`);
        console.log(`      修改时间: ${result.DateModified}`);
      });
    }
  } catch (error) {
    console.log(`❌ 搜索失败: ${error.message}`);
  }

  console.log('\n3. 测试文件类型搜索...');
  try {
    console.log('   搜索 .txt 文件...');
    console.log('   ⏳ 正在搜索，请稍候...');
    
    const startTime = Date.now();
    const results = await client.search('*.txt', { 
      maxResults: 3,
      includeFolders: false,
      includeFiles: true,
      timeout: 15000 // 15秒超时
    });
    const endTime = Date.now();
    
    console.log(`✅ 搜索完成！用时: ${endTime - startTime}ms`);
    console.log(`   找到 ${results.length} 个 .txt 文件`);
    
    if (results.length > 0) {
      results.forEach((result, index) => {
        console.log(`   ${index + 1}. ${result.Name}`);
      });
    }
  } catch (error) {
    console.log(`❌ 搜索失败: ${error.message}`);
  }

  console.log('\n🎉 测试完成！');
}

function formatFileSize(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

simpleTest().catch(console.error);
