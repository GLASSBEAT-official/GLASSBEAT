# Sanctuary scripts

聖域のスクリプトはこのフォルダに集約しています。読み込み順はルートの sanctuary.html で管理します。

- sanctuary.js: 広間・小部屋・楽曲への遷移
- sanctuary-mural.js / sanctuary-gate-rhythm.js: 壁画通路・奥の大扉・共鳴イベント
- sanctuary-record-room.js: 記録室の投影・カメラ・行動ログ。開門セーブから入室
- sanctuary-midboss*.js: Noesis の会話・空間・開始・帰還
- sanctuary-beyond.js / sanctuary-gate.js / sanctuary-space.js: 分岐・広間の大扉・空間投影
- sanctuary-*-puzzle.js / sanctuary-lights-out.js / sanctuary-polyomino.js / sanctuary-mirrors.js: 小部屋のパズル
- sanctuary-audio.js / sanctuary-dialogue.js / sanctuary-story.js / sanctuary-entry-transition.js: 共通機能

音声・画像・fetch の相対URLは HTML ページを基準とします。各スクリプトのフォルダを基準にはしません。

- sanctuary-dark-passage.js: 暗い通路・フェルマータ記号・研究施設の照明・警報。仮音源は soundSources に集約。会話終了後に暗転して高難度・一時キー配置の案内を表示し、選択後に song48/challenge.txt の弾幕イベントへ遷移します。D/F/G/H/JはこのイベントのURLでのみ適用し、保存設定を変更しません。敵ライフ・撃破条件はありません。
