#!/usr/bin/env node

/**
 * 内部复制sm25415相关文件，不依赖剪贴板
 */

import fs from 'fs-extra';
import path from 'path';
import os from 'os';

async function internalCopySM25415() {
  console.log('🔍 内部搜索并复制sm25415相关文件...\n');

  // 创建桌面文件夹
  const desktopPath = path.join(os.homedir(), 'Desktop');
  const targetFolderName = `SM25415搜索结果_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}`;
  const targetDir = path.join(desktopPath, targetFolderName);

  console.log(`📁 目标文件夹: ${targetDir}`);
  await fs.ensureDir(targetDir);

  // 搜索路径列表
  const searchPaths = [
    'C:\\Users\\admin\\Desktop',
    'D:\\',
    'E:\\',
    'F:\\'
  ];

  const foundFiles = [];
  const maxFiles = 100; // 限制最大文件数量，避免卡住

  console.log('\n1. 搜索Excel文件...');
  const excelExtensions = ['.xlsx', '.xls'];
  for (const searchPath of searchPaths) {
    if (await fs.pathExists(searchPath)) {
      console.log(`   🔍 搜索路径: ${searchPath}`);
      const excelFiles = await searchFilesInDirectory(searchPath, 'sm25415', excelExtensions, 2, 0, maxFiles);
      foundFiles.push(...excelFiles);
      console.log(`   ✅ 找到 ${excelFiles.length} 个Excel文件`);
    }
  }

  console.log('\n2. 搜索图片文件...');
  const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.tiff', '.webp'];
  for (const searchPath of searchPaths) {
    if (await fs.pathExists(searchPath)) {
      console.log(`   🔍 搜索路径: ${searchPath}`);
      const imageFiles = await searchFilesInDirectory(searchPath, 'sm25415', imageExtensions, 2, 0, maxFiles);
      foundFiles.push(...imageFiles);
      console.log(`   ✅ 找到 ${imageFiles.length} 个图片文件`);
    }
  }

  console.log(`\n📊 总计找到 ${foundFiles.length} 个文件`);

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
  console.log('\n3. 复制文件到桌面...');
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

async function searchFilesInDirectory(dirPath, searchTerm, extensions, maxDepth, currentDepth, maxFiles) {
  const foundFiles = [];

  if (currentDepth >= maxDepth || foundFiles.length >= maxFiles) {
    return foundFiles;
  }

  try {
    const items = await fs.readdir(dirPath);
    
    for (const item of items) {
      if (foundFiles.length >= maxFiles) break;
      
      const itemPath = path.join(dirPath, item);
      
      try {
        const stats = await fs.stat(itemPath);
        
        if (stats.isDirectory()) {
          // 递归搜索子目录
          const subFiles = await searchFilesInDirectory(itemPath, searchTerm, extensions, maxDepth, currentDepth + 1, maxFiles - foundFiles.length);
          foundFiles.push(...subFiles);
        } else if (stats.isFile()) {
          // 检查文件名是否包含搜索词
          const fileName = item.toLowerCase();
          const searchLower = searchTerm.toLowerCase();
          
          if (fileName.includes(searchLower)) {
            const ext = path.extname(item).toLowerCase();
            if (extensions.includes(ext)) {
              foundFiles.push(itemPath);
            }
          }
        }
      } catch (error) {
        // 忽略无法访问的文件/文件夹
        continue;
      }
    }
  } catch (error) {
    // 忽略无法访问的目录
  }

  return foundFiles;
}

// 运行搜索和复制
internalCopySM25415().catch(console.error);
