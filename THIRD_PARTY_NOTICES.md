# 第三方依赖与许可证（THIRD_PARTY_NOTICES）

本仓库除 `node_modules/` 外不包含第三方代码；依赖由 package-lock.json 锁定，在各 workspace /
reference / variants / controls / verifier 下 npm install 时安装。以下为直接依赖的许可证
（均来自各包 npm 元数据）：

| 包 | 版本 | 许可证 |
|---|---|---|
| react | 18.3.1 | MIT |
| react-dom | 18.3.1 | MIT |
| express | 4.22.3 | MIT |
| vite | 5.4.21 | MIT |
| @vitejs/plugin-react | 4.7.0 | MIT |
| typescript | 5.9.3 | Apache-2.0 |
| @types/react | 18.3.33 | MIT |
| @types/react-dom | 18.3.7 | MIT |
| playwright-core | 1.49.1 | Apache-2.0 |

第三方包各自保留其许可证；不把它们误标为自有。`node_modules` 不入库（.gitignore 排除）。
