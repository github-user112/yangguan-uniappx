/**
 * 仰观 · 算法层测试
 * 不依赖 HBuilderX / 支付宝开发者工具，纯 Node 跑 lib/ 里的移植代码。
 * 目的：证明「天文解算 + 星表」这两块从网页版搬到 uni-app x 后没有算错。
 *
 * 运行：node test/algo.test.mjs
 */
import Astronomy from '../lib/astronomy.js'
import Astro from '../lib/astro.js'
import SkyData from '../lib/data.js'

let pass = 0
const fails = []

function ok(name, cond, detail) {
  if (cond) { pass++; console.log(`  ✓ ${name}`) }
  else { fails.push(name + (detail ? ` — ${detail}` : '')); console.log(`  ✗ ${name}${detail ? ' — ' + detail : ''}`) }
}
function near(name, actual, expect, tol, unit = '') {
  const d = Math.abs(actual - expect)
  ok(name, d <= tol, `实际 ${actual.toFixed(4)}${unit}，期望 ${expect.toFixed(4)}${unit}，差 ${d.toFixed(4)}${unit}（容差 ${tol}）`)
}
function section(t) { console.log(`\n${t}`) }

// ---------------------------------------------------------------- 1. 星表完整性
section('1. 星表数据完整性')
ok('恒星 1627 颗', SkyData.stars.length === 1627, `实际 ${SkyData.stars.length}`)
ok('星座 88 个', SkyData.constellations.length === 88, `实际 ${SkyData.constellations.length}`)
ok('梅西耶天体 110 个', SkyData.deepsky.length === 110, `实际 ${SkyData.deepsky.length}`)
ok('二十八宿 28 个（有赤经的）', SkyData.mansions.length === 28, `实际 ${SkyData.mansions.length}`)
ok('三垣 3 个', SkyData.enclosures.length === 3, `实际 ${SkyData.enclosures.length}`)
ok('银河轮廓非空', SkyData.milkyway.length > 0, `实际 ${SkyData.milkyway.length}`)

// 索引可用性
const sirius = SkyData.starByHip[32349]
ok('HIP 32349 索引到天狼星', sirius && sirius.zh === '天狼', sirius ? sirius.zh : '未找到')
ok('中文名索引「天狼」', SkyData.starByName['天狼'] === sirius, SkyData.starByName['天狼'] ? 'ok' : '未找到')
ok('星座索引 CMa 存在', !!SkyData.constByAbbr['CMa'], '大犬座')
ok('梅西耶 M42 可按 id 查到', !!SkyData.deepskyById['M42'], String(SkyData.deepskyById['M42'] && SkyData.deepskyById['M42'].zh))

// 赤道单位向量必须是单位长度，否则投影会整体缩放
let worstNorm = 0
for (const s of SkyData.stars) {
  const n = Math.hypot(s.eq[0], s.eq[1], s.eq[2])
  worstNorm = Math.max(worstNorm, Math.abs(n - 1))
}
ok('全部恒星赤道向量为单位向量', worstNorm < 1e-9, `最大偏差 ${worstNorm.toExponential(2)}`)

// 星等排序合理：天狼星应是最亮的
const brightest = SkyData.stars.reduce((a, b) => (a.mag <= b.mag ? a : b))
ok('最亮星是天狼星', brightest.zh === '天狼', `实际 ${brightest.zh} mag=${brightest.mag}`)

// 每个星座都至少关联到一颗星。
// 已知例外：Men（山案座）最亮星 α Men = 5.08 等，而星表阈值收在 5.0 等，故关联不到星点。
// 这属于数据源的必然结果（原网页版同一份 bundle 亦如此），不是移植缺陷：星座连线来自 lines 数组，仍能正常绘制。
const emptyCons = SkyData.constellations.filter((c) => c.stars.length === 0).map((c) => c.a)
ok('空星座仅为 Men（山案座，最亮 5.08 等被 5.0 阈值截断）', emptyCons.length <= 1 && (emptyCons.length === 0 || emptyCons[0] === 'Men'), `空星座 ${emptyCons.join(',') || '无'}`)

// 星等阈值应在 5.0 附近（与原数据一致）
const faintest = Math.max(...SkyData.stars.map((s) => s.mag))
ok('星表星等阈值约 5.0', faintest > 4.9 && faintest <= 5.05, `最暗 ${faintest}`)

// ---------------------------------------------------------------- 2. 恒星时
section('2. 本地恒星时（LST）')
Astro.setLocation(39.9042, 116.4074, '北京')
const t0 = new Date('2026-11-27T12:00:00+08:00')
const lst = Astro.lstDeg(t0)
ok('LST 落在 [0,360)', lst >= 0 && lst < 360, `实际 ${lst.toFixed(3)}°`)

// 与 astronomy-engine 的 恒星时 独立算一遍交叉校验
const gastHours = Astronomy.SiderealTime(t0)
const expectLst = (((gastHours * 15 + 116.4074) % 360) + 360) % 360
near('LST 与 astronomy-engine 交叉一致', lst, expectLst, 1e-9, '°')

// 同一天相隔一个恒星日（23h56m4.09s）应回到几乎同一角度
const oneSiderealDay = 86164.0905 * 1000
const lst2 = Astro.lstDeg(new Date(t0.getTime() + oneSiderealDay))
const drift = Math.abs(((lst2 - lst + 540) % 360) - 180)
ok('过一个恒星日后 LST 复归', drift < 0.01, `漂移 ${drift.toFixed(5)}°`)

// ---------------------------------------------------------------- 3. 地平坐标变换
section('3. 赤道 → 地平 变换')
const M = Astro.horizontalMatrix(lst, 39.9042)

// 用天狼星交叉验证自写矩阵与官方 Horizon() 的一致性
const horSirius = Astronomy.Horizon(
  t0,
  new Astronomy.Observer(39.9042, 116.4074, 0),
  sirius.ra / 15,
  sirius.dec,
  null // null = 不计大气折射，才能和纯几何矩阵直接比较
)
const mine = Astro.toHorizontal(sirius.eq, M)
near('天狼星高度角一致', mine.alt, horSirius.altitude, 0.02, '°')
near('天狼星方位角一致', mine.az, ((horSirius.azimuth % 360) + 360) % 360, 0.02, '°')

// 北极星高度 ≈ 观测地纬度（经典天文常识，容差 1° 因为极星并不在天极上）
const polaris = SkyData.starByHip[11767]
if (polaris) {
  const p = Astro.toHorizontal(polaris.eq, M)
  near('北极星高度角 ≈ 北京纬度 39.90°', p.alt, 39.9042, 1.0, '°')
} else {
  ok('北极星 HIP 11767 可查', false, '未找到')
}

// 天极方向（dec = +90）的高度角必须精确等于纬度
const northPole = Astro.toHorizontal([0, 0, 1], M)
near('天极高度角 = 纬度', northPole.alt, 39.9042, 1e-6, '°')

// ---------------------------------------------------------------- 4. 日月位置
section('4. 日月与行星')
const bodies = Astro.bodyInfo(t0)
ok('返回 7 个天体（日月 + 5 行星）', bodies.length === 7, `实际 ${bodies.length}`)
const sun = bodies.find((b) => b.key === 'Sun')
const moon = bodies.find((b) => b.key === 'Moon')
ok('太阳条目存在且有方位角', sun && sun.alt != null && sun.az != null, sun ? `alt=${sun.alt.toFixed(2)} az=${sun.az.toFixed(2)}` : '缺失')
ok('月亮条目带月相与照亮比例', moon && moon.phaseAngle != null && moon.illum >= 0 && moon.illum <= 1, moon ? `相位 ${moon.phaseAngle.toFixed(1)}° 照亮 ${(moon.illum * 100).toFixed(1)}%` : '缺失')

// 11 月底正午太阳高度角 ≈ 90 - 纬度 - |赤纬|，赤纬约 -21.3° → 约 28.8°
const sunNoonAlt = sun.alt
ok('北京当地正午太阳高度角落在 27~31° 合理区间', sunNoonAlt > 27 && sunNoonAlt < 31, `实际 ${sunNoonAlt.toFixed(2)}°`)

// 太阳方位角正午应在正南附近（180°±15°）
ok('正午太阳方位角接近正南', Math.abs(sun.az - 180) < 15, `实际 ${sun.az.toFixed(2)}°`)

// 午夜太阳应在地平线以下
Astro.setLocation(39.9042, 116.4074, '北京')
const midnight = new Date('2026-11-27T00:00:00+08:00')
ok('午夜太阳在地平线下', Astro.sunAltitude(midnight) < 0, `高度角 ${Astro.sunAltitude(midnight).toFixed(2)}°`)
ok('正午太阳在地平线上', Astro.sunAltitude(t0) > 0, `高度角 ${Astro.sunAltitude(t0).toFixed(2)}°`)

// ---------------------------------------------------------------- 5. 换地点后结果随之改变
section('5. 换观测地')
const beijingPolaris = Astro.toHorizontal(polaris.eq, Astro.horizontalMatrix(Astro.lstDeg(t0), 39.9042)).alt
Astro.setLocation(-33.8688, 151.2093, '悉尼')
const sydneyLst = Astro.lstDeg(t0)
const sydneyPolaris = Astro.toHorizontal(polaris.eq, Astro.horizontalMatrix(sydneyLst, -33.8688)).alt
ok('南半球看不到北极星（高度角为负）', sydneyPolaris < 0, `北京 ${beijingPolaris.toFixed(1)}° → 悉尼 ${sydneyPolaris.toFixed(1)}°`)
ok('setLocation 生效', Astro.getLocation().name === '悉尼', Astro.getLocation().name)

// ---------------------------------------------------------------- 汇总
console.log('\n' + '─'.repeat(50))
if (fails.length === 0) {
  console.log(`全部通过：${pass} 项`)
  process.exit(0)
} else {
  console.log(`通过 ${pass} 项，失败 ${fails.length} 项：`)
  fails.forEach((f) => console.log('  - ' + f))
  process.exit(1)
}
