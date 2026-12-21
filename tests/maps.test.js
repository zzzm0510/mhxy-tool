import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { getMapById, maps } from '../src/config/maps';

describe('地图配置', () => {
  it('覆盖约定的 11 张地图', () => {
    expect(maps).toHaveLength(11);
    expect(maps.map((map) => map.name)).toEqual([
      '建邺城', '傲来国', '女儿村', '江南野外', '普陀山', '五庄观',
      '西梁女国', '宝象国', '朱紫国', '大唐境外', '长寿村',
    ]);
  });

  it('地图 ID 唯一且边界有效', () => {
    expect(new Set(maps.map((map) => map.id)).size).toBe(maps.length);
    for (const map of maps) {
      expect(map.maxX).toBeGreaterThan(0);
      expect(map.maxY).toBeGreaterThan(0);
      expect(map.calibrated).toBe(false);
    }
    expect(getMapById('jianye').name).toBe('建邺城');
    expect(getMapById('missing').name).toBe('建邺城');
  });

  it('所有本地底图文件存在', () => {
    for (const map of maps) {
      const filename = map.image.split('/').pop();
      const path = fileURLToPath(new URL(`../assets/maps/${filename}`, import.meta.url));
      expect(existsSync(path), `${map.name}: ${path}`).toBe(true);
    }
  });
});
