#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { EverythingClient } from './everything-client.js';
import fs from 'fs-extra';
import path from 'path';

class EverythingMCPServer {
  constructor() {
    this.server = new Server(
      {
        name: 'everything-mcp-server',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.everythingClient = new EverythingClient();
    this.setupToolHandlers();
  }

  setupToolHandlers() {
    // 列出可用工具
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: [
          {
            name: 'search_files',
            description: '使用Everything搜索文件',
            inputSchema: {
              type: 'object',
              properties: {
                query: {
                  type: 'string',
                  description: '搜索查询字符串',
                },
                maxResults: {
                  type: 'number',
                  description: '最大搜索结果数量',
                  default: 1000,
                },
                includeFolders: {
                  type: 'boolean',
                  description: '是否包含文件夹',
                  default: true,
                },
                includeFiles: {
                  type: 'boolean',
                  description: '是否包含文件',
                  default: true,
                },
                sortBy: {
                  type: 'string',
                  description: '排序方式',
                  enum: ['name', 'date', 'size', 'path', 'name_desc', 'date_desc', 'size_desc', 'path_desc'],
                  default: 'name',
                },
              },
              required: ['query'],
            },
          },
          {
            name: 'copy_search_results',
            description: '将搜索结果复制到指定文件夹',
            inputSchema: {
              type: 'object',
              properties: {
                query: {
                  type: 'string',
                  description: '搜索查询字符串',
                },
                targetDir: {
                  type: 'string',
                  description: '目标文件夹路径',
                },
                preserveStructure: {
                  type: 'boolean',
                  description: '是否保持目录结构',
                  default: false,
                },
                includeFolders: {
                  type: 'boolean',
                  description: '是否包含文件夹',
                  default: false,
                },
                maxFiles: {
                  type: 'number',
                  description: '最大复制文件数量',
                  default: 1000,
                },
                searchOptions: {
                  type: 'object',
                  description: '搜索选项',
                  properties: {
                    maxResults: { type: 'number', default: 1000 },
                    sortBy: { type: 'string', default: 'name' },
                  },
                },
              },
              required: ['query', 'targetDir'],
            },
          },
          {
            name: 'get_file_info',
            description: '获取文件详细信息',
            inputSchema: {
              type: 'object',
              properties: {
                filePath: {
                  type: 'string',
                  description: '文件路径',
                },
              },
              required: ['filePath'],
            },
          },
          {
            name: 'create_search_folder',
            description: '创建搜索结果文件夹并复制文件',
            inputSchema: {
              type: 'object',
              properties: {
                query: {
                  type: 'string',
                  description: '搜索查询字符串',
                },
                baseDir: {
                  type: 'string',
                  description: '基础目录路径（默认为当前目录）',
                  default: '.',
                },
                folderName: {
                  type: 'string',
                  description: '文件夹名称（默认为搜索查询）',
                },
                preserveStructure: {
                  type: 'boolean',
                  description: '是否保持目录结构',
                  default: false,
                },
                includeFolders: {
                  type: 'boolean',
                  description: '是否包含文件夹',
                  default: false,
                },
                maxFiles: {
                  type: 'number',
                  description: '最大复制文件数量',
                  default: 1000,
                },
                sortBy: {
                  type: 'string',
                  description: '排序方式',
                  default: 'name',
                },
              },
              required: ['query'],
            },
          },
          {
            name: 'check_everything_status',
            description: '检查Everything是否可用',
            inputSchema: {
              type: 'object',
              properties: {},
            },
          },
        ],
      };
    });

    // 处理工具调用
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        switch (name) {
          case 'search_files':
            return await this.handleSearchFiles(args);

          case 'copy_search_results':
            return await this.handleCopySearchResults(args);

          case 'get_file_info':
            return await this.handleGetFileInfo(args);

          case 'create_search_folder':
            return await this.handleCreateSearchFolder(args);

          case 'check_everything_status':
            return await this.handleCheckEverythingStatus();

          default:
            throw new Error(`Unknown tool: ${name}`);
        }
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: `Error: ${error.message}`,
            },
          ],
        };
      }
    });
  }

  async handleSearchFiles(args) {
    const {
      query,
      maxResults = 1000,
      includeFolders = true,
      includeFiles = true,
      sortBy = 'name',
    } = args;

    const results = await this.everythingClient.search(query, {
      maxResults,
      includeFolders,
      includeFiles,
      sortBy,
    });

    return {
      content: [
        {
          type: 'text',
          text: `找到 ${results.length} 个结果:\n\n${results
            .map((result, index) => {
              const name = result.Name || result.Filename || 'Unknown';
              const size = result.Size ? ` (${this.formatFileSize(result.Size)})` : '';
              const date = result.DateModified ? ` - ${result.DateModified}` : '';
              const type = result.IsFolder ? '[文件夹]' : '[文件]';
              return `${index + 1}. ${type} ${name}${size}${date}`;
            })
            .join('\n')}`,
        },
      ],
    };
  }

  async handleCopySearchResults(args) {
    const {
      query,
      targetDir,
      preserveStructure = false,
      includeFolders = false,
      maxFiles = 1000,
      searchOptions = {},
    } = args;

    const searchResults = await this.everythingClient.search(query, {
      maxResults: searchOptions.maxResults || 1000,
      includeFolders: searchOptions.includeFolders !== undefined ? searchOptions.includeFolders : true,
      includeFiles: searchOptions.includeFiles !== undefined ? searchOptions.includeFiles : true,
      sortBy: searchOptions.sortBy || 'name',
    });

    const copyResults = await this.everythingClient.copySearchResults(
      searchResults,
      targetDir,
      {
        preserveStructure,
        includeFolders,
        maxFiles,
      }
    );

    return {
      content: [
        {
          type: 'text',
          text: `搜索完成！\n\n` +
            `搜索查询: ${query}\n` +
            `找到文件: ${copyResults.total}\n` +
            `成功复制: ${copyResults.copied}\n` +
            `复制失败: ${copyResults.failed}\n` +
            `目标文件夹: ${targetDir}\n\n` +
            (copyResults.errors.length > 0
              ? `错误信息:\n${copyResults.errors.join('\n')}\n\n`
              : '') +
            `复制的文件:\n${copyResults.copiedFiles
              .map((file, index) => `${index + 1}. ${file.original} -> ${file.copied}`)
              .join('\n')}`,
        },
      ],
    };
  }

  async handleGetFileInfo(args) {
    const { filePath } = args;

    const fileInfo = await this.everythingClient.getFileInfo(filePath);

    return {
      content: [
        {
          type: 'text',
          text: `文件信息:\n\n` +
            `路径: ${fileInfo.path}\n` +
            `名称: ${fileInfo.name}\n` +
            `大小: ${this.formatFileSize(fileInfo.size)}\n` +
            `类型: ${fileInfo.isDirectory ? '文件夹' : '文件'}\n` +
            `创建时间: ${fileInfo.created}\n` +
            `修改时间: ${fileInfo.modified}\n` +
            `访问时间: ${fileInfo.accessed}`,
        },
      ],
    };
  }

  async handleCreateSearchFolder(args) {
    const {
      query,
      baseDir = '.',
      folderName,
      preserveStructure = false,
      includeFolders = false,
      maxFiles = 1000,
      sortBy = 'name',
    } = args;

    const finalFolderName = folderName || `搜索结果_${query.replace(/[<>:"/\\|?*]/g, '_')}_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}`;
    const targetDir = path.resolve(baseDir, finalFolderName);

    const searchResults = await this.everythingClient.search(query, {
      maxResults: 1000,
      includeFolders: true,
      includeFiles: true,
      sortBy,
    });

    const copyResults = await this.everythingClient.copySearchResults(
      searchResults,
      targetDir,
      {
        preserveStructure,
        includeFolders,
        maxFiles,
      }
    );

    return {
      content: [
        {
          type: 'text',
          text: `搜索文件夹创建完成！\n\n` +
            `搜索查询: ${query}\n` +
            `文件夹路径: ${targetDir}\n` +
            `找到文件: ${copyResults.total}\n` +
            `成功复制: ${copyResults.copied}\n` +
            `复制失败: ${copyResults.failed}\n\n` +
            (copyResults.errors.length > 0
              ? `错误信息:\n${copyResults.errors.join('\n')}\n\n`
              : '') +
            `复制的文件:\n${copyResults.copiedFiles
              .map((file, index) => `${index + 1}. ${file.original} -> ${file.copied}`)
              .join('\n')}`,
        },
      ],
    };
  }

  async handleCheckEverythingStatus() {
    const isAvailable = this.everythingClient.isAvailable;

    return {
      content: [
        {
          type: 'text',
          text: `Everything状态:\n\n` +
            `可用性: ${isAvailable ? '✅ 可用' : '❌ 不可用'}\n\n` +
            (isAvailable
              ? 'Everything已正确配置，可以开始搜索文件。\n\n' +
                '支持的搜索功能:\n' +
                '- 文件名搜索\n' +
                '- 路径搜索\n' +
                '- 文件大小和日期信息\n' +
                '- 多种排序方式\n' +
                '- 文件和文件夹过滤'
              : '请确保Everything已正确安装。\n\n' +
                '检查路径: D:\\Everything\\Everything.exe'),
        },
      ],
    };
  }

  formatFileSize(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  async run() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('Everything MCP Server running on stdio');
  }
}

const server = new EverythingMCPServer();
server.run().catch(console.error);
