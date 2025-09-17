#!/usr/bin/env node

/**
 * Everything SDK 测试脚本
 */

import { EverythingSDKClient } from './everything-sdk-client.js';

async function testEverythingSDK() {
  console.log('🧪 测试 Everything SDK...\n');

  const client = new EverythingSDKClient();

  console.log('1. 检查Everything SDK状态...');
  if (client.isAvailable) {
    console.log('✅ Everything SDK 可用');
  } else {
    console.log('❌ Everything SDK 不可用');
    console.log('   请检查DLL文件是否存在');
    return;
  }

  console.log('\n2. 测试基本搜索...');
  try {
    console.log('   搜索 notepad.exe...');
    const results = await client.search('notepad.exe', { maxResults: 5 });
    console.log(`✅ 找到 ${results.length} 个结果`);
    
    if (results.length > 0) {
      console.log('   搜索结果:');
      results.forEach((result, index) => {
        console.log(`   ${index + 1}. ${result.Name} (${result.FullPath})`);
        console.log(`      大小: ${formatFileSize(result.Size)}`);
        console.log(`      修改时间: ${result.DateModified}`);
        console.log(`      类型: ${result.IsFolder ? '文件夹' : '文件'}`);
      });
    }
  } catch (error) {
    console.log(`❌ 搜索失败: ${error.message}`);
  }

  console.log('\n3. 测试文件类型搜索...');
  try {
    console.log('   搜索 .txt 文件...');
    const results = await client.search('*.txt', { 
      maxResults: 3,
      includeFolders: false,
      includeFiles: true
    });
    console.log(`✅ 找到 ${results.length} 个 .txt 文件`);
    
    if (results.length > 0) {
      results.forEach((result, index) => {
        console.log(`   ${index + 1}. ${result.Name}`);
      });
    }
  } catch (error) {
    console.log(`❌ 搜索失败: ${error.message}`);
  }

  console.log('\n4. 测试文件夹搜索...');
  try {
    console.log('   搜索 Windows 文件夹...');
    const results = await client.search('Windows', { 
      maxResults: 3,
      includeFolders: true,
      includeFiles: false
    });
    console.log(`✅ 找到 ${results.length} 个文件夹`);
    
    if (results.length > 0) {
      results.forEach((result, index) => {
        console.log(`   ${index + 1}. ${result.Name} (${result.FullPath})`);
      });
    }
  } catch (error) {
    console.log(`❌ 搜索失败: ${error.message}`);
  }

  console.log('\n5. 测试文件复制...');
  try {
    const searchResults = await client.search('notepad.exe', { maxResults: 1 });
    if (searchResults.length > 0) {
      const testDir = './test-sdk-results';
      const copyResults = await client.copySearchResults(
        searchResults,
        testDir,
        { preserveStructure: false, maxFiles: 1 }
      );
      
      console.log('✅ 文件复制测试完成');
      console.log(`   目标文件夹: ${testDir}`);
      console.log(`   成功复制: ${copyResults.copied} 个文件`);
      console.log(`   复制失败: ${copyResults.failed} 个文件`);
    } else {
      console.log('⚠️  没有找到测试文件，跳过复制测试');
    }
  } catch (error) {
    console.log(`❌ 复制测试失败: ${error.message}`);
  }

  console.log('\n🎉 SDK测试完成！');
}

function formatFileSize(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

testEverythingSDK().catch(console.error);
