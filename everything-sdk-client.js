import ffi from 'ffi-napi';
import ref from 'ref-napi';
import fs from 'fs-extra';
import path from 'path';

/**
 * Everything SDK客户端封装类
 * 使用FFI调用Everything DLL进行文件搜索
 */
export class EverythingSDKClient {
  constructor() {
    this.isAvailable = false;
    this.everythingLib = null;
    this.initializeSDK();
  }

  /**
   * 初始化Everything SDK
   */
  initializeSDK() {
    try {
      // 根据系统架构选择DLL
      const is64Bit = process.arch === 'x64';
      const dllPath = is64Bit 
        ? path.join(process.cwd(), 'everything sdk', 'dll', 'Everything64.dll')
        : path.join(process.cwd(), 'everything sdk', 'dll', 'Everything32.dll');

      // 检查DLL文件是否存在
      if (!fs.existsSync(dllPath)) {
        throw new Error(`Everything DLL not found at: ${dllPath}`);
      }

      // 定义Everything DLL的函数接口
      this.everythingLib = ffi.Library(dllPath, {
        'Everything_SetSearchW': ['void', ['pointer']],
        'Everything_QueryW': ['int', ['int']],
        'Everything_GetNumResults': ['int', []],
        'Everything_GetResultFileNameW': ['pointer', ['int']],
        'Everything_GetResultPathW': ['pointer', ['int']],
        'Everything_GetResultSize': ['longlong', ['int']],
        'Everything_GetResultDateModified': ['longlong', ['int']],
        'Everything_GetResultDateCreated': ['longlong', ['int']],
        'Everything_GetResultDateAccessed': ['longlong', ['int']],
        'Everything_GetResultAttributes': ['int', ['int']],
        'Everything_IsFileResult': ['int', ['int']],
        'Everything_IsFolderResult': ['int', ['int']],
        'Everything_IsVolumeResult': ['int', ['int']],
        'Everything_GetLastError': ['int', []],
        'Everything_Reset': ['void', []],
        'Everything_SetSort': ['void', ['int']],
        'Everything_SetRequestFlags': ['void', ['int']]
      });

      this.isAvailable = true;
      console.log(`Everything SDK initialized successfully with ${is64Bit ? '64-bit' : '32-bit'} DLL`);
    } catch (error) {
      console.error('Failed to initialize Everything SDK:', error.message);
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
      throw new Error('Everything SDK is not available. Please check DLL files.');
    }

    const {
      maxResults = 1000,
      includeFolders = true,
      includeFiles = true,
      sortBy = 'name' // name, date, size, path
    } = options;

    try {
      // 重置Everything状态
      this.everythingLib.Everything_Reset();

      // 设置搜索查询
      const queryBuffer = Buffer.from(query + '\0', 'utf16le');
      this.everythingLib.Everything_SetSearchW(queryBuffer);

      // 设置排序方式
      const sortFlags = this.getSortFlags(sortBy);
      this.everythingLib.Everything_SetSort(sortFlags);

      // 设置请求标志
      let requestFlags = 0x00000001; // EVERYTHING_REQUEST_FILE_NAME
      if (includeFiles) requestFlags |= 0x00000002; // EVERYTHING_REQUEST_PATH
      if (includeFolders) requestFlags |= 0x00000004; // EVERYTHING_REQUEST_FULL_PATH_AND_FILE_NAME
      requestFlags |= 0x00000008; // EVERYTHING_REQUEST_SIZE
      requestFlags |= 0x00000010; // EVERYTHING_REQUEST_DATE_MODIFIED
      requestFlags |= 0x00000020; // EVERYTHING_REQUEST_DATE_CREATED
      requestFlags |= 0x00000040; // EVERYTHING_REQUEST_ATTRIBUTES
      
      this.everythingLib.Everything_SetRequestFlags(requestFlags);

      // 执行搜索
      const queryResult = this.everythingLib.Everything_QueryW(1); // 1 = EVERYTHING_SORT_NAME_ASCENDING
      
      if (queryResult === 0) {
        const errorCode = this.everythingLib.Everything_GetLastError();
        throw new Error(`Everything query failed with error code: ${errorCode}`);
      }

      // 获取结果数量
      const numResults = this.everythingLib.Everything_GetNumResults();
      const resultCount = Math.min(numResults, maxResults);

      const results = [];

      // 遍历结果
      for (let i = 0; i < resultCount; i++) {
        try {
          const result = await this.getResultInfo(i);
          if (result) {
            results.push(result);
          }
        } catch (error) {
          console.warn(`Failed to get result ${i}: ${error.message}`);
        }
      }

      return results;
    } catch (error) {
      throw new Error(`Search failed: ${error.message}`);
    }
  }

  /**
   * 获取单个结果信息
   * @param {number} index - 结果索引
   * @returns {Object} 结果信息
   */
  async getResultInfo(index) {
    try {
      // 获取文件名
      const fileNamePtr = this.everythingLib.Everything_GetResultFileNameW(index);
      const fileName = this.readWideString(fileNamePtr);

      // 获取路径
      const pathPtr = this.everythingLib.Everything_GetResultPathW(index);
      const filePath = this.readWideString(pathPtr);

      // 获取文件大小
      const size = this.everythingLib.Everything_GetResultSize(index);

      // 获取日期
      const dateModified = this.everythingLib.Everything_GetResultDateModified(index);
      const dateCreated = this.everythingLib.Everything_GetResultDateCreated(index);
      const dateAccessed = this.everythingLib.Everything_GetResultDateAccessed(index);

      // 获取属性
      const attributes = this.everythingLib.Everything_GetResultAttributes(index);

      // 检查文件类型
      const isFile = this.everythingLib.Everything_IsFileResult(index);
      const isFolder = this.everythingLib.Everything_IsFolderResult(index);
      const isVolume = this.everythingLib.Everything_IsVolumeResult(index);

      return {
        Name: fileName,
        Filename: fileName,
        Path: filePath,
        FullPath: path.join(filePath, fileName),
        Size: size,
        DateModified: this.formatDate(dateModified),
        DateCreated: this.formatDate(dateCreated),
        DateAccessed: this.formatDate(dateAccessed),
        Attributes: attributes,
        IsFile: isFile === 1,
        IsFolder: isFolder === 1,
        IsVolume: isVolume === 1
      };
    } catch (error) {
      throw new Error(`Failed to get result info for index ${index}: ${error.message}`);
    }
  }

  /**
   * 读取宽字符串
   * @param {Buffer} ptr - 字符串指针
   * @returns {string} 字符串内容
   */
  readWideString(ptr) {
    if (!ptr || ptr.isNull()) {
      return '';
    }

    try {
      // 读取宽字符串直到遇到null终止符
      let offset = 0;
      const buffer = Buffer.alloc(1024);
      
      while (offset < 1024) {
        const char1 = ptr.readUInt8(offset);
        const char2 = ptr.readUInt8(offset + 1);
        
        if (char1 === 0 && char2 === 0) {
          break;
        }
        
        buffer[offset] = char1;
        buffer[offset + 1] = char2;
        offset += 2;
      }
      
      return buffer.toString('utf16le', 0, offset);
    } catch (error) {
      return '';
    }
  }

  /**
   * 格式化日期
   * @param {number} timestamp - 时间戳
   * @returns {string} 格式化的日期字符串
   */
  formatDate(timestamp) {
    if (timestamp === 0) {
      return '';
    }
    
    try {
      // Everything使用FILETIME格式（100纳秒为单位，从1601年1月1日开始）
      const unixTimestamp = (timestamp - 116444736000000000) / 10000000;
      const date = new Date(unixTimestamp * 1000);
      return date.toISOString();
    } catch (error) {
      return '';
    }
  }

  /**
   * 获取排序标志
   * @param {string} sortBy - 排序方式
   * @returns {number} 排序标志
   */
  getSortFlags(sortBy) {
    const sortFlags = {
      'name': 0x00000001,      // EVERYTHING_SORT_NAME_ASCENDING
      'date': 0x00000002,      // EVERYTHING_SORT_DATE_MODIFIED_ASCENDING
      'size': 0x00000004,      // EVERYTHING_SORT_SIZE_ASCENDING
      'path': 0x00000008,      // EVERYTHING_SORT_PATH_ASCENDING
      'name_desc': 0x00000010, // EVERYTHING_SORT_NAME_DESCENDING
      'date_desc': 0x00000020, // EVERYTHING_SORT_DATE_MODIFIED_DESCENDING
      'size_desc': 0x00000040, // EVERYTHING_SORT_SIZE_DESCENDING
      'path_desc': 0x00000080  // EVERYTHING_SORT_PATH_DESCENDING
    };
    
    return sortFlags[sortBy] || sortFlags['name'];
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
