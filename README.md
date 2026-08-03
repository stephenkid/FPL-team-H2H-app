# fpl_team_h2h

FPL 团队赛本地应用。

## 运行

需要 Node.js 20，并确保能够访问 `https://fantasy.premierleague.com`。

```bash
npm install
npm run dev
```

访问 `http://localhost:3000`。

团队名单和赛程位于 `lib/team-h2h-config.ts`。运行时缓存保存在 `.data/cache`，删除该目录即可清空缓存。
