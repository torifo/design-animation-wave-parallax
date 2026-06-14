---
name: anim-wave-parallax
description: "Fluid / organic scroll-linked animation (pure HTML/CSS/JS, no deps). Use when you need a scroll-linked effect with a fluid / organic feel — e.g. ファーストビュー、ブランドの「呼吸」を見せたいセクション. 複数 SVG レイヤーの波が**スクロール速度**に反応して跳ね上がる奥行き演出。そっと巻けば動かず、速く弾くと前景ほど大きく上昇し、止めれば rest へ戻る。各レイヤーは独立した横ドリフトも併走し、静止中も微動を保つ。"
---

# anim-wave-parallax (B·Sc · SVG ウェーブパララックス)

Pure HTML + CSS + vanilla JS, **zero dependencies**. 複数 SVG レイヤーの波が**スクロール速度**に反応して跳ね上がる奥行き演出。そっと巻けば動かず、速く弾くと前景ほど大きく上昇し、止めれば rest へ戻る。各レイヤーは独立した横ドリフトも併走し、静止中も微動を保つ。

## When to use / 使いどころ
- **EN:** a *scroll-linked* effect with a *fluid / organic* feel.
- **JP:** 流体・有機 × スクロール連動。推奨配置: ファーストビュー、ブランドの「呼吸」を見せたいセクション

## Bundled assets / 同梱アセット
This skill folder is the reference implementation — copy from these files:
- `index.html` — full working demo (open to preview)
- `style.css` — component styles
- `script.js` — the self-contained logic
- `README.md` — full human-facing doc (JP): mechanism, accessibility, constraints

## How to apply / 組み込み手順
Copy the component CSS block from `style.css` and the script from `script.js` (no build step), then follow the markup/parameters below.

### 1. 3 ファイルをコピー

```
your-project/
├── index.html
├── wave-parallax.css      # 本ディレクトリの style.css をリネーム
└── wave-parallax.js       # 本ディレクトリの script.js をリネーム
```

### 2. マークアップ

```html
<link rel="stylesheet" href="./wave-parallax.css">

<section class="wave-parallax" data-wave-parallax>
  <div class="wp-content">
    <h1 class="wp-title">Your hero text</h1>
    <p class="wp-lead">Lead text...</p>
  </div>
  <div class="wp-layers" aria-hidden="true">
    <div class="wp-layer"
         data-wave-speed="0.15" data-wave-amp="50" data-wave-base="180"
         data-wave-segments="3" data-wave-color="#b9c8e8" data-wave-drift="42"></div>
    <div class="wp-layer"
         data-wave-speed="0.32" data-wave-amp="40" data-wave-base="215"
         data-wave-segments="5" data-wave-color="#d2a5cb" data-wave-drift="32"></div>
    <div class="wp-layer"
         data-wave-speed="0.55" data-wave-amp="28" data-wave-base="245"
         data-wave-segments="7" data-wave-color="#ee7191" data-wave-drift="22"></div>
    <div class="wp-layer"
         data-wave-speed="0.88" data-wave-amp="18" data-wave-base="275"
         data-wave-segments="11" data-wave-color="#ff2d55" data-wave-drift="14"></div>
  </div>
</section>

<script src="./wave-parallax.js"></script>
```

### 3. レイヤー順序の原則

- マークアップで **上に書いたレイヤーが背面**、下に書いたものが前面
- 背面ほど `data-wave-speed` を小さく、`data-wave-segments` を少なく、`data-wave-amp` を大きく → 「遠くて大きな波」
- 前面ほど `data-wave-speed` を大きく、`data-wave-segments` を多く、`data-wave-amp` を小さく → 「近くて細かい波」
- 色は背面を淡く（彩度低）、前面を濃く（彩度高）
- 背面のクレスト（`base - amp`）は前面より十分高く（小さい値に）置く

### 4. 3 つの独立した調整軸

混同しやすいが、以下は別々のパラメータが制御する：

| 見た目 | 制御するもの | 効く属性 |
|---|---|---|
| **波の高さ（振幅）** | 波の山の深さ | `data-wave-amp` |
| **波の縦位置（rest）** | 波の中心線の高さ | `data-wave-base` |
| **速度への反応の強さ** | 各レイヤーの speed | `data-wave-speed` |
| **最大上昇量の全体スケール** | `MAX_BASE`（JS 定数） | `script.js` |
| **奥行き（レイヤー間の視差）** | speed の **差分** | `data-wave-speed`（隣接差） |

> `data-wave-speed` は波の高さ（振幅）を変えない。スクロール速度への反応の強さだけを制御する。高さを変えたいなら `data-wave-amp`。

### 5. 「よく跳ねる」と「背面が隠れない」を両立させる

速く巻いた瞬間、前面レイヤーは speed が大きいぶん大きく跳ね上がり、その不透明領域（波＋下部バッファ）が背面波を覆っていく。これを避けつつダイナミックな反応を保つコツ：

- **全体の speed は大きく**（例 0.4〜0.6）→ よく跳ねる
- **隣接レイヤー間の speed 差は小さく**（例 0.06 刻み）→ ピーク時も背面が覆われにくい

背面を最大上昇時まで見せ続ける条件（位置ベース時代の「スクロール量」が「`MAX_BASE`」に置き換わった）：

```
(前面 speed − 背面 speed) × MAX_BASE  <  前面と背面のクレスト間隔(px)
```

- 既定値の例：speed 0.44〜0.62（差は 0.18）、`MAX_BASE` 820、クレスト間隔 158px → 0.18 × 820 = 148px < 158px なので最大上昇時もぎりぎり背面が見える
- 最大上昇量 = `MAX_BASE × speed`。前面（0.62）は `820 × 0.62 ≒ 508px` 跳ね上がり、ヒーロー上部のキッカー（DESIGN STUDY 表記）付近まで到達する
- もっと高く／低く跳ねさせたいなら全レイヤーの speed を一律に増減するか `MAX_BASE` を変える（speed の差分は保つ）
- バッファは `section.height` ぶんあるので、最大上昇量が section 高さ未満である限り底は埋まり続ける

## Customize / カスタマイズ
### レイヤーごとの data 属性
| 属性 | 役割 | 範囲の目安 |
|---|---|---|
| `data-wave-speed` | スクロール速度への反応の強さ（大きいほど速く巻いた時に大きく跳ねる） | 0.4 〜 0.6 |
| `data-wave-amp` | 波の振幅（viewBox=320 内の px） | 10 〜 60 |
| `data-wave-base` | 波の中心線 Y 座標（viewBox 上） | 150 〜 290 |
| `data-wave-segments` | 波の山の数（多いほど密） | 3 〜 12 |
| `data-wave-color` | 塗り色 | 任意の CSS color |
| `data-wave-drift` | 横ドリフト一周の秒数（小さいほど速い） | 10 〜 60 |

> `data-wave-segments` は内部的に偶数化される（path の終端を始端に揃えるため）
### カスタマイズ可能な CSS 変数
| 変数 | 役割 | デフォルト |
|---|---|---|
| `--wp-height` | ヒーロー全体の高さ | `100vh` |
| `--wp-bg` | 背景色（最背景レイヤーより奥） | `#f4f3ee` |
| `--wp-content-w` | テキスト最大幅 | `1100px` |

### よくある調整例

```css
/* ダークモード（夜の海） */
.wave-parallax{
  --wp-bg:#08111c;
}
/* 個別レイヤーは data-wave-color を寒色系に差し替え */

/* ボリュームを抑える（コンパクト） */
.wave-parallax{ --wp-height:70vh; }

/* 静寂モード（ドリフト速度を全レイヤー一括で遅く） */
.wp-layer svg{ animation-duration:90s !important; }
```

---
> Full mechanism, accessibility and known constraints: see **`README.md`** / 詳細・機構・アクセシビリティは README.md 参照。
