import { spawn } from 'child_process';
import fs from 'fs-extra';
import path from 'path';

/**
 * Everything客户端封装类
 * 通过Everything命令行工具进行文件搜索
 */
export class EverythingClient {
  constructor() {
    // ES工具的路径
    this.esPath = 'D:\\Everything\\es.exe';
    this.everythingPath = 'D:\\Everything\\Everything.exe';
    this.isAvailable = false;
    // 同步检查可用性
    this.checkAvailabilitySync();
  }

  /**
   * 同步检查Everything是否可用
   */
  checkAvailabilitySync() {
    try {
      fs.accessSync(this.esPath);
      this.isAvailable = true;
      console.log('ES工具 is available');
    } catch (error) {
      console.warn('ES工具 not found at D:\\Everything\\es.exe');
      this.isAvailable = false;
    }
  }

  /**
   * 检查Everything是否可用
   */
  async checkAvailability() {
    try {
      await fs.access(this.esPath);
      this.isAvailable = true;
      console.log('ES工具 is available');
    } catch (error) {
      console.warn('ES工具 not found at D:\\Everything\\es.exe');
      this.isAvailable = false;
    }
  }

  /**
   * 搜索文件
   * @param {string} query - 搜索查询
   * @param {Object} options - 搜索选项
   * @returns {Promise<Array>} 搜索结果数组
   */
  async search(query, options = {}) {
    if (!this.isAvailable) {
      throw new Error('Everything is not available. Please check Everything installation.');
    }

    const {
      maxResults = 1000,
      includeFolders = true,
      includeFiles = true,
      caseSensitive = false,
      wholeWords = false,
      regex = false,
      timeout = 30000 // 30秒超时
    } = options;

    return new Promise((resolve, reject) => {
      // 构建ES命令行参数
      const args = [];
      
      // 使用ES工具进行搜索
      args.push(`"${query}"`);
      
      // 设置最大结果数
      args.push('-n', maxResults.toString());
      
      // 设置输出格式为CSV
      args.push('-csv');
      
      // 设置其他选项
      if (!includeFolders) {
        args.push('/a-d'); // 只搜索文件
      }
      if (!includeFiles) {
        args.push('/ad'); // 只搜索文件夹
      }
      if (caseSensitive) {
        args.push('-i');
      }
      if (wholeWords) {
        args.push('-w');
      }
      if (regex) {
        args.push('-r');
      }

      console.log('ES command:', this.esPath, args.join(' '));
      console.log(`⏱️  搜索超时时间: ${timeout/1000}秒`);

      const process = spawn(this.esPath, args, {
        stdio: ['pipe', 'pipe', 'pipe'],
        shell: true
      });

      let output = '';
      let errorOutput = '';
      let isCompleted = false;

      // 设置超时
      const timeoutId = setTimeout(() => {
        if (!isCompleted) {
          console.log('⏰ 搜索超时，正在终止进程...');
          process.kill('SIGTERM');
          reject(new Error(`Search timeout after ${timeout/1000} seconds`));
        }
      }, timeout);

      process.stdout.on('data', (data) => {
        output += data.toString();
        console.log('📄 收到数据，长度:', data.length);
      });

      process.stderr.on('data', (data) => {
        errorOutput += data.toString();
        console.log('⚠️  错误输出:', data.toString());
      });

      process.on('close', (code) => {
        if (isCompleted) return;
        isCompleted = true;
        clearTimeout(timeoutId);
        
        console.log(`✅ ES进程结束，退出代码: ${code}`);
        if (errorOutput) {
          console.log('错误输出:', errorOutput);
        }
        
        if (code !== 0 && code !== 1) {
          reject(new Error(`ES process exited with code ${code}: ${errorOutput}`));
          return;
        }

        try {
          const results = this.parseCSVOutput(output);
          console.log(`🎉 解析完成，找到 ${results.length} 个结果`);
          resolve(results);
        } catch (error) {
          reject(new Error(`Failed to parse ES output: ${error.message}`));
        }
      });

      process.on('error', (error) => {
        if (isCompleted) return;
        isCompleted = true;
        clearTimeout(timeoutId);
        reject(new Error(`Failed to start ES process: ${error.message}`));
      });
    });
  }

  /**
   * 解析CSV输出
   * @param {string} csvOutput - CSV格式的输出
   * @returns {Array} 解析后的结果数组
   */
  parseCSVOutput(csvOutput) {
    const lines = csvOutput.trim().split('\n');
    if (lines.length === 0) {
      return [];
    }

    const results = [];
    
    // ES工具的CSV输出格式：第一行是标题，后续行是文件路径
    for (let i = 1; i < lines.length; i++) { // 跳过第一行标题
      const line = lines[i].trim();
      if (!line) continue;

      // 对于ES工具，每行直接是文件路径
      const fullPath = line.replace(/^"|"$/g, ''); // 移除首尾引号
      if (fullPath && fullPath !== 'Filename') { // 跳过标题行
        const result = {
          Name: path.basename(fullPath),
          Filename: path.basename(fullPath),
          Path: path.dirname(fullPath),
          FullPath: fullPath,
          Size: 0, // ES工具默认不输出文件大小
          DateModified: '',
          DateCreated: '',
          DateAccessed: '',
          Attributes: '',
          IsFile: true,
          IsFolder: false
        };
        results.push(result);
      }
    }

    return results;
  }

  /**
   * 解析CSV行（处理引号内的逗号）
   * @param {string} line - CSV行
   * @returns {Array} 解析后的值数组
   */
  parseCSVLine(line) {
    const values = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        values.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    
    values.push(current.trim());
    return values;
  }

  /**
   * 获取文件信息
   * @param {string} filePath - 文件路径
   * @returns {Promise<Object>} 文件信息
   */
  async getFileInfo(filePath) {
    try {
      const stats = await fs.stat(filePath);
      return {
        path: filePath,
        name: path.basename(filePath),
        size: stats.size,
        isDirectory: stats.isDirectory(),
        isFile: stats.isFile(),
        created: stats.birthtime,
        modified: stats.mtime,
        accessed: stats.atime
      };
    } catch (error) {
      throw new Error(`Failed to get file info for ${filePath}: ${error.message}`);
    }
  }

  /**
   * 复制文件到目标文件夹
   * @param {string} sourcePath - 源文件路径
   * @param {string} targetDir - 目标文件夹路径
   * @param {boolean} preserveStructure - 是否保持目录结构
   * @returns {Promise<string>} 复制后的文件路径
   */
  async copyFile(sourcePath, targetDir, preserveStructure = false) {
    try {
      await fs.ensureDir(targetDir);
      
      const fileName = path.basename(sourcePath);
      let targetPath;
      
      if (preserveStructure) {
        const relativePath = path.relative(process.cwd(), sourcePath);
        targetPath = path.join(targetDir, relativePath);
        await fs.ensureDir(path.dirname(targetPath));
      } else {
        targetPath = path.join(targetDir, fileName);
      }

      await fs.copy(sourcePath, targetPath);
      return targetPath;
    } catch (error) {
      throw new Error(`Failed to copy file ${sourcePath}: ${error.message}`);
    }
  }

  /**
   * 批量复制搜索结果
   * @param {Array} searchResults - 搜索结果数组
   * @param {string} targetDir - 目标文件夹路径
   * @param {Object} options - 复制选项
   * @returns {Promise<Object>} 复制结果统计
   */
  async copySearchResults(searchResults, targetDir, options = {}) {
    const {
      preserveStructure = false,
      includeFolders = false,
      maxFiles = 1000
    } = options;

    const results = {
      total: searchResults.length,
      copied: 0,
      failed: 0,
      errors: [],
      copiedFiles: []
    };

    await fs.ensureDir(targetDir);
    const filesToCopy = searchResults.slice(0, maxFiles);

    for (const result of filesToCopy) {
      try {
        const filePath = result.FullPath || result.Path;
        if (!filePath) continue;

        const exists = await fs.pathExists(filePath);
        if (!exists) {
          results.failed++;
          results.errors.push(`File not found: ${filePath}`);
          continue;
        }

        const stats = await fs.stat(filePath);
        if (stats.isDirectory() && !includeFolders) {
          continue;
        }

        const copiedPath = await this.copyFile(filePath, targetDir, preserveStructure);
        results.copied++;
        results.copiedFiles.push({
          original: filePath,
          copied: copiedPath
        });

      } catch (error) {
        results.failed++;
        results.errors.push(`Failed to copy ${result.Name || result.Filename}: ${error.message}`);
      }
    }

    return results;
  }
}
