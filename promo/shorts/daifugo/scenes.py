#!/usr/bin/env python3
"""見どころの盤面を組んで scenes.json に書き出す。

砂嵐・暗殺・スペ3返し・4止め・ジョーカー2枚出しは、特定の手札がそろって
いないと発動しない。ふつうに配ってもまず出ないので、こちらで局面を用意する。
盤面は localStorage の「途中から」の保存形式に流し込むだけで、判定も演出も
ゲーム本体がそのまま動かす。

  python3 scenes.py        # → scenes.json
"""
import json
import os

SUITS = ["♠", "♥", "♦", "♣"]
FACES = ["3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A", "2"]
JOKER = [52, 53]


def C(s):
    """'♠3' → カードの番号。'JOKER1'/'JOKER2' も使える。"""
    if s.startswith("JOKER"):
        return JOKER[int(s[5:]) - 1]
    suit, face = s[0], s[1:]
    return SUITS.index(suit) * 13 + FACES.index(face)


def ids(*names):
    return [C(n) for n in names]


def single(card, by=1):
    """場に単騎が出ている状態"""
    c = C(card)
    return {"cards": [c], "type": "set",
            "rank": 13 if c >= 52 else c % 13,
            "count": 1, "jokerOnly": c >= 52, "by": by}


def pair(a, b, by=1):
    c = sorted([C(a), C(b)])
    return {"cards": c, "type": "set", "rank": c[0] % 13,
            "count": 2, "jokerOnly": False, "by": by}


# 相手の手札。見せ場に関係しないので、枚数が自然に見えればよい
FILL = [
    ids("♣8", "♦9", "♥10", "♣J", "♦Q", "♠A"),
    ids("♥6", "♣9", "♦10", "♠J", "♥Q", "♣A", "♦K"),
    ids("♦6", "♥9", "♣10", "♥J", "♠Q", "♦A"),
]


SCENES = [
    dict(
        key="spade3",
        rules=["spade3"],
        field=single("JOKER1"),
        me=ids("♠3", "♠7", "♥7", "♠K"),
        play=ids("♠3"),
        cap=["①スペ3返し", "ジョーカーの単騎は ♠3 で返せる"],
        hold=0.7,
    ),
    dict(
        key="assassin",
        rules=["assassin"],
        field=single("♠2"),
        me=ids("♣3", "♠7", "♥7", "♠K"),
        play=ids("♣3"),
        cap=["②暗殺", "最強の2に、3の単騎をぶつけて勝つ"],
        hold=0.7,
    ),
    dict(
        key="stop4",
        rules=["cut8", "stop4"],
        field=single("♠7", by=2),
        # CPU1 は ♠8 しか出せない。出すと8切りになり、止める窓が開く
        cpu1=ids("♠8", "♣3"),
        me=ids("♠4", "♥4", "♠K", "♥K"),
        current=1,
        play=ids("♠4", "♥4"),
        cap=["③4止め", "8切りは、4を2枚出せば止められる"],
        hold=0.9,
        lead=2.2,
    ),
    dict(
        key="joker2",
        rules=["joker2"],
        field=pair("♠2", "♥2"),
        me=ids("JOKER1", "JOKER2", "♠7", "♥7"),
        play=ids("JOKER1", "JOKER2"),
        cap=["④ジョーカー2枚出し", "2枚のジョーカーは、最強の2枚組"],
        hold=0.7,
    ),
    dict(
        key="rev",
        rules=["rev"],
        field=None,
        me=ids("♠7", "♥7", "♦7", "♣7", "♠K"),
        play=ids("♠7", "♥7", "♦7", "♣7"),
        cap=["⑤革命", "同じ数字4枚で、強さが丸ごと逆転する"],
        hold=0.9,
    ),
    dict(
        key="sandstorm",
        rules=["sandstorm"],
        field=single("JOKER1"),
        me=ids("♠3", "♥3", "♦3", "♠7", "♥7"),
        play=ids("♠3", "♥3", "♦3"),
        cap=["⑥砂嵐", "3を3枚。場に何が出ていても勝てる"],
        hold=1.0,
    ),
]


def build():
    out = []
    for s in SCENES:
        hands = [s["me"], s.get("cpu1") or FILL[0][:], FILL[1][:], FILL[2][:]]
        field = s.get("field")
        used = [c for h in hands for c in h] + (field["cards"] if field else [])
        dup = {c for c in used if used.count(c) > 1}
        if dup:
            raise SystemExit("%s: 同じ札が2か所にある %s" % (s["key"], sorted(dup)))
        if not set(s["play"]) <= set(s["me"]):
            raise SystemExit("%s: 出す札が手札に無い" % s["key"])
        out.append({
            "key": s["key"],
            "cap": s["cap"],
            "play": s["play"],
            "hold": s["hold"],
            "lead": s.get("lead", 0.9),
            # localStorage に流し込む盤面（daifugo の snapshot と同じ形）
            "board": {
                "mode": "cpu", "cpus": 3, "playerCount": 4,
                "names": ["あなた", "CPU1", "CPU2", "CPU3"],
                "rules": {k: True for k in s["rules"]},
                "custom": [], "hands": hands, "field": field,
                "current": s.get("current", 0),
                "lastPlayer": field["by"] if field else -1,
                "revolution": False, "direction": 1, "elevenBack": False,
                "bindSuits": None, "rankLock": None, "roundStarted": True,
                "finishedOrder": [], "foulOrder": [], "demotedOrder": [],
                "session": None,
            },
        })
    return out


if __name__ == "__main__":
    data = build()
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "scenes.json")
    json.dump(data, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("scenes.json: %d場面" % len(data))
    for s in data:
        print("  %-10s %s" % (s["key"], s["cap"][0]))
