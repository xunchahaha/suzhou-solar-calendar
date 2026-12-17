# 知时斋 · 节气光历

本地构建使用 Node.js 24，三维页面产物不需要运行时依赖。先在本目录运行 `npm ci`，再执行 `npm test` 和 `npm run build`。两份 HTML 和离线单元测试生成到上级目录的 outputs。开发预览用 `npm run dev` 生成 dev.html。

- sun.mjs 处理北京时间、视太阳时正午、理论节气、正午钉位和光斑支持函数。
- drawing.mjs 统一导出坐标表、毫米图形和工作簿。
- house、east、west、garden 使用 kit 的米制 Z 向上几何。audit.mjs 在批处理前按单件检验支承关系、实物面穿插与空间边界。
- batch、render、shaders 和 calendar-model 处理合批、真实孔板、独立遮挡、铜线、受光、影子和动态光尘。
- main.mjs 和 ui.mjs 负责相机、时间轴与放样抽屉。

`node probe.mjs` 使用本机 Chrome 生成 audit.json。复拍工具为 review.py，依赖 Python Playwright。e2e.py 在离线浏览器实际下载后核对打包版，verify-files.py 回读 CSV、Excel、CAD、放样图和 PNG，依赖 openpyxl、ezdxf 和 Pillow。benchmark.mjs 统计真实动画帧间隔。excel/build.mjs 是单独的交付清单生成器，使用本机 artifact-tool。
