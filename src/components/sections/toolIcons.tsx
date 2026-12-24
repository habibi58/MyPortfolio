// The logo and light color of every tool.
import type { ReactNode } from 'react';
import AntigravityLogo from '@lobehub/icons/es/Antigravity/components/Mono';
import CursorLogo from '@lobehub/icons/es/Cursor/components/Mono';
import { DiMsqlServer } from 'react-icons/di';
import { FaWindows } from 'react-icons/fa6';
import {
  SiApachespark, SiClaude, SiCss, SiDart, SiDatabricks, SiFlutter, SiGithub, SiHtml5, SiJavascript, SiPhp, SiPython,
  SiReact, SiSqlite, SiTailwindcss, SiTypescript, SiVite, SiWindsurf,
} from 'react-icons/si';
import { TbBrandCSharp, TbBrandVisualStudio, TbSql } from 'react-icons/tb';
import { VscAzure, VscVscode } from 'react-icons/vsc';

const powerBiLogo = (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <rect x="3" y="12" width="7" height="11" rx="1" opacity="0.5" />
    <rect x="8" y="6.5" width="7" height="16.5" rx="1" opacity="0.7" />
    <rect x="14" y="1" width="7" height="22" rx="1" />
  </svg>
);

/** Colors are lighter than the brand's own where that would be too dark on black. `scale` helps thin logos. */
export const toolIcons: Record<string, { logo: ReactNode; color: string; scale?: number }> = {
  azure: { logo: <VscAzure />, color: '#4db2ff' },
  databricks: { logo: <SiDatabricks />, color: '#ff6a50' },
  pyspark: { logo: <SiApachespark />, color: '#ff9248' },
  'power-bi': { logo: powerBiLogo, color: '#f7cd2e' },
  'sql-server': { logo: <DiMsqlServer />, color: '#ff8f8f', scale: 1.35 },
  sql: { logo: <TbSql />, color: '#8dbbff' },
  sqlite: { logo: <SiSqlite />, color: '#6cc5f5' },
  python: { logo: <SiPython />, color: '#ffd44d' },
  react: { logo: <SiReact />, color: '#61dafb' },
  typescript: { logo: <SiTypescript />, color: '#5fa4f5' },
  javascript: { logo: <SiJavascript />, color: '#f7df1e' },
  html: { logo: <SiHtml5 />, color: '#ff7a4d' },
  css: { logo: <SiCss />, color: '#b48cff' },
  tailwind: { logo: <SiTailwindcss />, color: '#38c6f8' },
  vite: { logo: <SiVite />, color: '#b38dff' },
  flutter: { logo: <SiFlutter />, color: '#54c5f8' },
  dart: { logo: <SiDart />, color: '#45cdb8' },
  php: { logo: <SiPhp />, color: '#a3adff' },
  csharp: { logo: <TbBrandCSharp />, color: '#c08fff' },
  'vb-net': { logo: <TbBrandVisualStudio />, color: '#8ea6ff' },
  windsurf: { logo: <SiWindsurf />, color: '#5fe3c0' },
  cursor: { logo: <CursorLogo />, color: '#ffffff' },
  'claude-code': { logo: <SiClaude />, color: '#ec8a68' },
  windows: { logo: <FaWindows />, color: '#4fb8ff' },
  antigravity: { logo: <AntigravityLogo />, color: '#8ab4ff' },
  'vs-code': { logo: <VscVscode />, color: '#4db5ff' },
  github: { logo: <SiGithub />, color: '#ffffff' },
};
