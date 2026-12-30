#!/usr/bin/env python3
"""Packs the supplied sprite sheets into the textures the game loads.

    python3 scripts/pack-sheets.py [--debug DIR] [--only KEY[,KEY...]]

--only packs those keys (PACKED) and their <key>Field and <key>Icon alone and
merges them into sheets.json, its other keys kept (locked: several may run).

art-src/sheets/<name>.png  the sheets as they were handed over, never edited
src/assets/sheets/<key>.png  every frame of one, in cells of one size
src/assets/sheets/sheets.json  the cells and the frames' names (src/sheets.ts)

Nothing of a picture is redrawn: no grid, no palette, no frame left out. A
frame is cut out, its background keyed away, set on its feet in a cell and
resized once (SCALE, an area filter), every colour kept.

Needs numpy and opencv-python.
"""

from __future__ import annotations

import fcntl
import json
import runpy
import shutil
import subprocess
import sys
import tempfile
from math import gcd, lcm
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "art-src" / "sheets"
OUT = ROOT / "src" / "assets" / "sheets"

# Screen pixels to a sheet pixel, one ratio for every sheet so the fighters
# keep the sizes the sheets give them beside each other, but the TROLL
# KING's in battle (TROLL_BATTLE). 5/8: the others' tallest poses, as their
# breathing (4px), a CHG's throb (x1.08), an enrage's (x1.15) and a blow's
# PARRY cue (drawn up x1.1, leant back: TROLL_BATTLE) lift them, stay under
# the battle's stat windows (to y 202 with their rims) from the ground line
# (y 456), the closest the FLAME DRAKE's rage (206 at the cue, 212 at its
# throb), but for the MOSS GOLEM's raised fists at its cue: 200.9, a pixel
# into the rim.
NUM, DEN = 5, 8
# The TROLL KING's battle frames, 14% smaller than the others' ratio: at 5/8
# its raised club (charge, 430 sheet px over its feet) went 38px over y 202
# at its blow's PARRY cue (BattleScene enemyLunge: drawn up x1.1 about its
# feet and leant 14 degrees back), 30 at a CHG's throb, 20 at an enrage's
# (rage), and 10 in the dash, there under the ATB window. The largest ratio
# under 5/8 whose cells keep CELL_STEP that has it clear of y 202 in every
# one, its breath at its highest: the cue's 203.4 the closest (a CHG's 210,
# an enrage's 218, the dash's 228), where 5/9 left the cue at 196.
TROLL_BATTLE = (20, 37)
# The SLIME's and the GOBLIN's battle frames, a ratio each: the two sheets are
# not drawn to one size (the SLIME stands 220 sheet px tall, the GOBLIN 269)
# and the 32-cell grids they stand in for were both 88px tall in battle. Each
# to 1.18-1.19 times that, as the five sheets before them came out at
# 1.15-1.2 times theirs: the SLIME 105px tall and 115 wide (its grid 88 and
# 112), the GOBLIN 104 and 110 with its club (88 and 84), beside the hero's
# 140 and the KING SLIME's 176. A ratio is 20/n here: a cell's sides are
# CELL_STEP's and whole sheet px (42 and 52 a step). The steps either side:
# the SLIME at 1/2 is 110px and 119 wide, the biggest thing in a pack and
# 11px into each neighbour in a pack of five (FOE_XS, 108px apart; 7 at this,
# the grid's 4), and at 5/11 100px, under the GOBLIN; the GOBLIN at 2/5 is
# 108px (1.23) and at 10/27 100. Their outlines come out 6.7 and 4.6px
# (14 and 12 sheet px), between the hero's 4.4 and the KING SLIME's 9.4.
# The tallest either gets is the GOBLIN's raised club in its blow's cue
# (BattleScene FOE_REAR_SHAPE): 339 sheet px, 130px, 143 as it rears, its top
# at y 309, under the foe window (to y 202) and the tail of a two-row speech
# bubble over its head (to y 296; on touch, y 322, it brushes it for the
# cue). In a pack the club crosses its own plate (y 318..342) for that cue.
# Both sheets `despill`: of the texels within two of the empty, 2522 of the
# SLIME's 7600 kept its magenta by over 0.1 (a purple rim about its black
# outline on every backdrop, plainest in the cave) and 5411 of the GOBLIN's
# 10946 its blue (a blue rim in the cave, where it is met); 2 and 447 with
# it. The GOBLIN's 447 are its own outline, drawn a navy next to black
# (1, 1, 20): the outer two sheet px of it go to black, and nothing else of
# it changes (no opaque texel of its body's colours by over 4 levels of 255,
# none of the fill of its hurt's pale blue ticks at all).
# The GOBLIN's battle has a new sheet since, at a ratio of its own (BATTLES);
# this one stays its map's (at half) and its cursed twin's.
SLIME_BATTLE = (10, 21)
GOBLIN_BATTLE = (5, 13)
# The BAT's battle frames, a flier's. The sheet's bat is drawn stout, its
# head and body two fifths of its span (359 sheet px, 216 tall with its
# ears) where the 64-cell grid's were under a third of 124px, 58 tall. So
# not by its height alone, as the SLIME and the GOBLIN were set: at 1.18
# times the grid's (20/63: 69px tall) its span is 0.92 times the grid's
# (114px), its outline 3px by the median where the hero's and the GOBLIN's
# are 4, and on a map (half this, off_battle) it is 34px tall and 57 wide,
# under the map grid's 36 and 62, which was drawn larger than the battle
# grid's half. At 1/3 it hovers 72px tall and 120 wide, 1.24 and 0.97 times
# the battle grid's, its outline 4px, and on a map it is the map grid's size
# (36 and 60); a screen px is 3 sheet px a side, whole (6 on a map, 12 in
# its icon). In a pack of five (FOE_XS, 108px apart) its wings are 6px into
# each neighbour's, the grid's 8. The steps over: 5/14 is 77px and 128
# (1.33 times the height, 10px into each neighbour), 5/13 83 and 138 (a head
# as big as the GOBLIN's body, 15px).
# `flat`, every frame centred on its span: a frame's lowest eighth, where
# the feet are looked for, holds a wing in four of the battle's six, and set
# on that its body stood 18 sheet px (6px) to a side from idle to idle2, every
# breath, and 47 (16px) in its hurt. On the span they are 3.5 and 14 (1 and
# 5px), and its wind-up (charge) and its dive (attack) lead 22 and 32 (7 and
# 11px) toward the hero. Each frame on its own lowest row, as the battle
# hangs a flier by it (BattleScene FLY_LIFT, y 392 at rest): the wind-up's
# body rides 26 sheet px (9px) higher than at rest, its legs let down, the
# hurt's 12 (4px) lower. Hung on the top row's one line (`ground`) the
# wind-up, drawn 18 sheet px up the sheet, rose 6px more and its dive sank 2.
# The tallest it gets is that wind-up at its blow's cue (BattleScene
# FOE_REAR_SHAPE): 90px, 98 as it rears, its wing's tip at y 288 at the
# highest of its hover, under the foe window (to y 202) and, in a pack,
# across its own plate (y 286..310) for that cue, as the GOBLIN's club is.
# Its ears at rest hover at y 312..323, under that plate, whose stack (chip
# and mark) starts at y 234 (FoePlates STACK_TOP_MIN 208).
# `despill`: of the texels within two of the empty, 506 of its 8873 kept the
# sheet's green by over 0.1 (its outline is near black, so most of the green
# left in it is dark: 1956 texels move by over 4 levels of 255, (1, 29, 11)
# to (1, 9, 11) on average); 2 with it. Nothing inside the rim moves, nor
# any of the 126 white texels of its fangs and its hurt's ticks.
BAT_BATTLE = (1, 3)
# The WASP's battle frames, a flier's, short of the 1.18 the SLIME and the
# GOBLIN were set to: 1.04 times its 64-cell grid's height (96px, 112 wide
# with its wings spread to the camera), 100px and 104 at rest, 118 across in
# its dart. A flier's lowest pixel hangs 64px over the ground whatever its
# size (BattleScene FLY_LIFT, y 392), so all it grows by goes on its top,
# and a pack's plate has nowhere to go over it: the plate's stack keeps from
# y 208 down (FoePlates STACK_TOP_MIN), where the grid's head at y 296 had it
# already, and a higher head has the plate moved down onto it. At 20/51 (1.18:
# 113px and 119 wide) the plate is 14px down on the wing, 61 texels of the
# stand under it at rest and 271 at the top of its hover (8px, every 2.2s),
# and the wasp is 11px into each neighbour in a pack of five (FOE_XS, 108px
# apart; the grid's 4); at 10/27 (1.11) none at rest, 104 at the hover's top.
# This is the largest 20/n that keeps the wing out from under the plate: its
# tip (y 292 at rest) comes up to the plate's rim (to y 284) at the hover's
# top, two rows of it (22 texels at the most) under the rim as it leans in
# with its gauge near full, and it is into no neighbour. Its outline 2.8px
# (8 sheet px; by that measure the hero's is 4.3, the GOBLIN's 3.3 and the
# SLIME's 5.2). The tallest it gets is its raised wings at its blow's cue
# (charge: 325 sheet px, 112px, drawn up x1.1 and leant back, BattleScene
# FOE_REAR_SHAPE): their top at y 260 at the highest of its hover (267 seen),
# under the foe window (to y 202); in a pack they cross its own plate for
# that cue, as the GOBLIN's club does.
# `flat`, every frame centred on its whole span: it stands on nothing, and
# set on its lowest eighth (a sting's tip, a leg's) its body was 12px left
# of the cell's middle at rest, 18 in its wind-up and 5 in its dart, which so
# fell back 7px from the hero as it struck, in a cell 20px wider. On its span
# the body keeps within 4px, the dart's 3 toward the hero. `ground`, a row's
# frames on one line: the sheet draws a row's bodies at one height, the
# dart's legs 19 sheet px over the line the stands' stings end on and the
# side's 46. Each on its own lowest row, the dart's body sank 7px as it
# struck and, on a map, its side's head 8px as it turned.
# `despill`: of the 12443 opaque texels within two of the empty, 662 kept the
# sheet's green by over 0.1; 5 with it. 3175 texels move by over 4 levels of
# 255, all but one in that rim and 3162 of them its near-black outline's;
# none of its wings' pale blue does (144, 177, 219 on average before and
# after), nor does the key take any of it (the nearest wing texel is 0.66
# from the green, the key's edge 0.5). `key_hue`: the 23 it left green, 18
# of them further in than the rim, erased: the inner edge of a far wing drawn
# green in the charge (9 texels, at the cue) and the gaps between its legs
# (14).
WASP_BATTLE = (10, 29)
# The WOLF's battle frames, at the GOBLIN's ratio: the two sheets are drawn to
# one size (their outlines 10 and 11 sheet px by one measure, 3.8 and 4.2px
# here; the hero's 4.4). Not by its height alone, as the SLIME and the GOBLIN
# were set: its 64-cell grid was a wolf drawn long and low (122px wide and 78
# tall in battle), the sheet's stands compact with its ears and its tail up
# (332 sheet px wide and 277 tall), so 1.18 times the grid's height (1/3: 92px
# tall and 111 wide) is 0.91 times its width and 1.06 times its area, where
# the SLIME and the GOBLIN came out 1.27 and 1.7 times their grids' areas:
# under both of them (105 and 104px), the smallest thing in a fight, its
# outline 3.3px. At 5/13 it stands 107px tall and 128 wide, 1.37 and 1.05
# times the grid's, 1.42 times its area (1.19 a side, what the others' heights
# are): as tall as the two to its ears and the longest of the three, as its
# grid was. The steps either side: 10/27 is 103px and 123 (1.31 times the
# area), 2/5 is 111 and 133 (1.53). It is fought alone (the town's meadows,
# the ABYSS: no field's pack has one, pack.ts FIELD_FOES), so its 128px meet
# no neighbour's. The tallest it gets is its hurt's ticks, 109px over its
# feet, and its leap's ears, 108: their top at y 343 with its breath and at
# y 332 as its dash leans it in (measured over three fights), far under the
# foe window (to y 202).
# `ground`: the top row's frames on one ground line, so its leap (attack) is
# the 25 sheet px (10px) off the ground it is drawn at, its head as high as
# it stands; on its own lowest row, a hind paw, it dived 10px under that. The
# row under it each on its own (`own`, all four): its rage ends on that row's
# median, its hurt, side and back 1 sheet px under, 4 over and 6 under it.
# `flat` for the leap: set on the feet under it, that one hind paw, it was
# 43px ahead of the others in a cell 240px wide (160 with it).
# `despill`: of the texels within two of the empty, 2030 of its 12204 kept
# the sheet's green by over 0.1; 2 with it. Only the rim's green moves: none
# of the 397 white texels of its fangs and its hurt's ticks, nor of its eyes'
# 155 yellow, by over 4 levels of 255. `key_hue`: what it left green further
# in erased, 10 texels, 4 of them by its paws at rest.
WOLF_BATTLE = (5, 13)
# The SPIDER's battle frames, by its mass and not its height, and short of
# the others' 1.18 a side for the packs it stands in. Its 64-cell grid was a
# spider with its legs arched up over its back (104px a side in battle), the
# sheet's sits low with its legs spread (334 sheet px wide, 226 tall), so by
# its height (1.18: 0.54) it would be 182px wide. By its drawn texels at 5/11
# it is the 1.41 times its grid's the others are (1.19 a side, the WOLF's
# 1.42): 152px wide and 103 tall, and in a pack of five (FOE_XS, 108px apart)
# two of them 44px into each other's legs. At 5/12 it is 139px and 94 (1.34
# and 0.91 times its grid's), its texels 1.18 times the grid's and 0.96
# times the ORC's beside it (the two grids' 1.03), and two are 31px into
# each other's legs at five, every body clear of the next (in a pack of
# four, 140px apart, none). Its outline 11 sheet px by the median
# run, 4.6px (the GOBLIN's and the WOLF's at 5/13 4.6 and 3.8). The tallest
# it gets is its front legs raised at its blow's cue (charge, 106px; 111 in
# its rage, which no ordinary species wears): its top about y 340 as it
# rears (BattleScene FOE_REAR_SHAPE), far under the foe window (to y 202).
# `flat`, every frame centred on its span: on the feet in a frame's lowest
# eighth its body went 17px toward the hero as it raised its front legs
# (charge) and 28 as it reared in its rage, its legs to the back left on
# the ground, and its cell was 220px wide (160 with it); on its span the
# body keeps within 4px of the idle's, the charge's 4 back from the hero.
# `despill`: of the 36207 opaque texels within two of the empty, 7460 kept
# the sheet's green by over 0.1; none with it, and nothing further in moves.
SPIDER_BATTLE = (5, 12)
# The ORC's battle frames, at 1.18-1.19 times its 64-cell grid's height as
# the SLIME's and the GOBLIN's: 119px tall and 114 wide (its grid 100 and
# 100), its texels 1.27 times the grid's. The steps either side: 5/14 is
# 117px (1.17), 10/27 121 (1.21). Its outline 11 sheet px, 4.0px. The
# tallest it gets is its club raised at its blow's cue (charge: 396 sheet px,
# 144px, about 158 as it rears, BattleScene FOE_REAR_SHAPE): its top at
# about y 306 in a pack's front row, under the foe window (to y 202); in a
# pack it crosses its own plate for that cue, as the GOBLIN's club does.
# Every frame on its feet: its body keeps within 4px of the idle's (the club
# to the left), its back 13px right of it with the club in the other hand.
# `despill`: its outline is a navy next to black (3, 3, 16), the GOBLIN's
# blue's twin: of the 32647 texels within two of the empty, 12953 kept the
# sheet's blue by over 0.1, none with it, the outer two sheet px of that navy
# going to black; the 3136 further in that are bluer than that are its own
# outline's (1, 1, 30), as the GOBLIN's.
ORC_BATTLE = (4, 11)
# The NIGHT WISP's battle frames, a flier's, at 1.22 times its 64-cell
# grid's height (88px; 108 at rest), 0.97 times its width (84; 82) and 1.06
# times its texels: its flame is drawn slimmer than the grid's, so 10/31 (1.18
# a side by height) is 0.99 times its texels. Never in a pack (a rare, the
# town's at night), so no plate holds its top, as the WASP's is held: at rest
# it hangs from y 392 (BattleScene FLY_LIFT) to 284, 276 at the top of its
# hover, its rage's 3 higher. Its outline 9 sheet px, 3px; a screen px is 3
# sheet px a side, whole (6 on a map, 12 in its icon), as the BAT's.
# `flat`, every frame centred on its whole span, its embers included: its
# dart (attack), a tongue of flame trailed out behind it, leads 6px toward
# the hero. `ground`, a row's frames on one line: the sheet draws a row's
# flames at one height, each frame's lowest pixel an ember's or a flame's
# tip (the wind-up's 7 sheet px over the idle's, the dart's 11). Its side,
# on the lower row, floats 5px over that line on a map, which keeps its face
# within 2px of the front's as it turns; on its own lowest row it was 3px
# under.
# Every ember is kept: none is under 40 sheet px or over 48 from its flame
# (frames_of), so nothing of the sheet is left out.
# `despill`: of the 34346 texels within two of the empty, 4081 kept the
# sheet's green by over 0.1; none with it. Its blues and white never have
# green over blue, so none of them moves: the 6028 texels that do are in that
# rim, a green-tinged navy, (0, 108, 40) to (0, 40, 40) at the median.
WISP_BATTLE = (1, 3)
# The FROST MOTH's battle frames, a flier in the snow field's packs, held
# under its plate at the WASP's ratio: 1.02 times its 64-cell grid's height
# (96px; 98 at rest), 0.83 times its width (120; 100) and 0.89 times its
# texels (8144; 7234). The sheet's moth folds its wings closer than the
# grid's spread them, so it is as tall and narrower, and at the 1.18 it
# would be 113px tall, its plate 14px down on its wings. At rest it hangs
# from y 392 (BattleScene FLY_LIFT) to 294, its plate's band to y 286 (the
# head read off its body grid, 296), which the top of its hover (8px) meets
# and does not cross. At 20/57, the next 20/n, it is 99px tall and its top
# row (11 texels) went under that band at the hover's top. 100px wide at
# rest, 8px clear of each neighbour in a pack of five (FOE_XS, 108px apart).
# The tallest it gets is its swept wings at its blow's cue (charge, 100px,
# drawn up x1.1 and leant back, BattleScene FOE_REAR_SHAPE): their top about
# y 274 at the hover's top, under the foe window (to y 202); in a pack they
# cross its own plate for that cue, as the WASP's do. Its rage (112px) no
# ordinary species wears.
# `flat`, every frame centred on its whole span: on the feet in a frame's
# lowest eighth (its abdomen's tip, a hind wing's) its head went 56 sheet px
# (19px) toward the hero in its wind-up (charge) where on its span it goes
# 26; its dart (attack) leads 38 (13px). `ground`, a row's frames on one
# line: the sheet draws a row's bodies at one height, the eyes of the
# idle2, the wind-up and the dart within 2 sheet px of each other, the
# idle's 22 higher as it beats its wings up (8px a breath). On its own
# lowest row the four spread 40, and on a map its side's face was 45 sheet
# px under the front's for the 16 on the line.
# `despill`: of the 32874 opaque texels within two of the empty, 6839 kept
# the sheet's green by over 0.1; none with it. 10298 move by over 4 levels
# of 255, every one in that rim: its pale blues and white never have green
# over blue, so none of the wings moves. `key_hue`: the 195 it left green,
# further in than the rim, erased: a wisp of it between the wind-up's wings
# (76) and between the dart's wings and antennae (76).
FROST_MOTH_BATTLE = (10, 29)
# The FIRE IMP's battle frames, by its mass and not its height, as the WOLF's
# and the SPIDER's: its 64-cell grid was an imp with its wings folded up
# behind it (112px tall and 100 wide in battle), the sheet's spreads them
# (278 sheet px tall at rest, 316 wide), so at 1.18 times the grid's height
# (10/21: 133px) it would be 152px wide and 1.64 times its texels. At 4/9 it
# stands 124px tall and 141 wide, 1.11 and 1.41 times the grid's, its
# texels 1.43 times the grid's (7608; 10904), 1.2 a side, the WOLF's 1.42.
# In a pack of five (FOE_XS, 108px apart) its wings are 33px into each
# neighbour's, every back row a step behind, and the bodies under them
# (from 48px left of its middle to 34 right, its tail's curl to 65) keep
# apart. Its head at rest at y 332 in the front row (FRONT_ROW_DROP), 316
# in the back; the tallest it gets is its arms raised at its blow's cue
# (charge, 132px, drawn up x1.1 and leant back, BattleScene
# FOE_REAR_SHAPE), its top about y 306, under the foe window (to y 202); in
# a pack it crosses its own plate for that cue, as the GOBLIN's club does.
# On its feet but for its swoop (attack, `flat`): set on its trailing feet,
# the lowest eighth of it, its head went 96 sheet px (43px) toward the hero
# from the idle's; centred on its span it leads by 26 (12px).
# `despill`: of the 40105 opaque texels within two of the empty, 9316 kept
# the sheet's green by over 0.1; none with it. 16385 move by over 4 levels
# of 255, every one in that rim: its reds, its horns' bone and its eyes'
# yellow never have green over red. `key_hue`: the 104 it left green, further
# in, erased (39 of them between the idle2's horns), and with them crumbs of
# dark green by the hurt's face.
FIRE_IMP_BATTLE = (4, 9)
# The YETI's battle frames, at 1.18 times its 64-cell grid's height as the
# SLIME's, the GOBLIN's and the ORC's: 123px tall and 122 wide (its grid 104
# and 104), its texels 1.21 times the grid's (8656; 10470). The sheet's yeti
# is drawn as squat as the grid's, so its height is its mass too. The steps
# either side: 5/12 is 118px (1.13), 4/9 125 (1.21). In a pack of five
# (FOE_XS, 108px apart) it is 14px into each neighbour; its head at rest at
# y 341 in the front row (FRONT_ROW_DROP), 317 in the back, a pixel under
# the FIRE IMP's. The tallest it gets is its fists raised over its head for
# a CHG's wind-up and its blow's cue (charge, 127px; x1.08 at a CHG's throb,
# drawn up x1.1 and leant back at the cue, BattleScene FOE_REAR_SHAPE): its
# top about y 320, under the foe window (to y 202); in a pack it crosses its
# own plate for that cue, as the GOBLIN's club does.
# Every frame on its feet: its punch (attack) throws its fist 49px further
# ahead than its front at rest, its feet where they stood.
# `despill`: of the 23886 opaque texels within two of the empty, 3680 kept
# the sheet's green by over 0.1; none with it. 5846 move by over 4 levels
# of 255, every one in that rim, (3, 71, 29) to (3, 29, 29) on average: its
# white and pale blue fur and its navy hands never have green over blue.
# `key_hue`: the 23 it left green, further in, erased (13 in its idle, by its
# face, 10 in its wind-up).
YETI_BATTLE = (10, 23)
# The SALAMANDER's battle frames, by its mass and not its height, and held
# to the SPIDER's room in a pack: its 64-cell grid was a lizard as tall as
# it was long (100px a side in battle), the sheet's lies long and low (338
# sheet px wide at rest, 233 tall), so by its height (1.18: 1/2) it would be
# 169px wide. At 5/11 it is the 1.43 times its grid's texels the WOLF and
# the FIRE IMP are, 154px long and 106 tall, and in a pack of five (FOE_XS,
# 108px apart) each is 46px into its neighbours, a tail's curl over a head.
# At 5/12 it lies 141px long and 97 tall (1.41 and 0.97 times the grid's),
# its texels 1.2 times the grid's (6384; 7650), the SPIDER's 1.18, and 33px
# into each neighbour at five, where the FIRE IMP's wings are 33 and the
# SPIDER's legs 31. The tallest it gets is its rearing for a CHG's wind-up
# and its blow's cue (charge, 109px, about 120 drawn up at the cue): its
# top about y 340, far under the foe window (to y 202); in a pack it crosses
# its own plate for that cue, as the GOBLIN's club does.
# Every frame on its feet: its tail's curl ends 84px behind its middle at
# rest, its snout 57px ahead, where its FLAME SPIT leaves (fx.ts).
# `despill`: of the 32417 opaque texels within two of the empty, 7553 kept
# the sheet's green by over 0.1; none with it. 13673 move by over 4 levels
# of 255, every one in that rim, (4, 49, 4) to (4, 6, 4) on average: its
# reds, its flames' yellow and its belly's tan never have green over red.
# The 41 that stay green, further in, are the sheet's own specks.
SALAMANDER_BATTLE = (5, 12)
# a cell's sides in screen px: whole sheet px at NUM/DEN (5), and the halves
# and quarters the battle reads (sheets.ts: 4)
CELL_STEP = 20
# sheet px of empty margin round the tallest and widest frame
PAD = 6

BOSS = ["idle", "idle2", "charge", "attack", "hurt", "rage", "side", "back"]
HERO = (
    [f"down{i}" for i in range(4)]
    + [f"up{i}" for i in range(3)]
    + [f"run{i}" for i in range(7)]
    + [f"atk{i}" for i in range(7)]
    + [f"hurt{i}" for i in range(4)]
    + [f"ko{i}" for i in range(3)]
)

# The hero on a map: a field sprite is drawn a texel a screen pixel, and at
# 5/16 the hero stands 71px, a fifth over the townsfolk (55-59px on their
# walk sheets, the keepers 56-60). Its feet 30px under the cell's middle,
# where the maps' hero has them (its shadow, its body).
FIELD = (
    [f"down{i}" for i in range(4)]
    + [f"up{i}" for i in range(3)]
    + [f"run{i}" for i in range(7)]
    + ["atk0"]
)
# The map hero's walks (sheets.ts FIELD_WALKS), a sheet of their own: a row
# a way (toward the camera, away from it, to the right, to the left), each a
# stand and six steps, put together from the three sheets handed over
# (hero-walk-sheet.py: none had every step toward the camera). Its stand is
# 221 sheet px tall toward the camera, 71px on a map at 10/31, the height the
# first map sheet's has ("heroField", 69); 66 away from it (its walk 66-68)
# and 69 to a side (the run 66, 68 in the air). Its cells, 70x100,
# are under heroField's 80x100, the size sheets.ts bakes every map frame to.
# Its left row is not packed (`only`; sheets.ts mirrors the right): it stands
# 5% taller (226 sheet px for 215) and kicks its foot up to the belt.
# Down and up are centred on the head (`head`) and the right on its body's
# box (`flat`): over a row's seven frames the head stays within 0.2px down
# and 0.3 up, and within 1.4 over the run, 3px ahead of the stand's as the
# run leans. The cape swings the box down and up; on the head the right's
# feet would be behind the middle, where the shadow is. A row's frames on
# one ground line: a foot lifted toward the camera hangs under it.
# `key_hue`: the sheets left specks of their green between the legs; the hero
# has no green of its own. Of the packed texels 5 are green by over 10 levels.
WALK = [f"{way}{i}" for way in ("down", "up", "right", "left") for i in range(7)]
WALK_HEAD = [name for name in WALK if name.startswith(("down", "up"))]
WALK_SIDE = [f"right{i}" for i in range(7)]

# key: the file, its frames across and down, their names in reading order.
# `ground: "row"`: the frames of a row of the sheet share a ground line (a
# leap leaves it, a run's passing frame too); without it every frame stands
# on its own lowest row. `own`: frames on their own lowest row all the same
# (lying down). `flat`: frames centred on their whole body, not their feet.
# `scale` and `step`: screen px to a sheet px and what a cell's sides are
# multiples of, where not NUM/DEN and CELL_STEP. `only`: the frames packed.
# `feet`: the feet line this many px under the cell's middle.
# `despill`: the background's colour taken out of the figures' rim too
# (load()): True, or a share of it (0..1). `bare`: frames packed without the
# specks drawn next to them (frames_of), their figure alone.
# `head`: frames centred on the top 40% of their body (a head), not their feet.
# `stand`: the columns of the sheet a frame's feet are looked for between,
# where something else of it is as low (a club swung down).
# `across`: the cells a row of the packed sheet has, where not 8.
# `key_hue`: the smudges of the background's colour inside a figure erased
# (smudges()), the share its key is over the others by: only for a sheet with
# no colour of that hue of its own.
# `refill`: the figures' own colours the key took inside them taken back
# (refilled()), the RGB distance a true gap comes nearer the background than.
SHEETS: dict[str, dict] = {
    "hero": {
        "file": "hero.png",
        "cols": 7,
        "rows": 4,
        "names": HERO,
        "ground": "row",
        "own": ["ko0", "ko1", "ko2"],
        "flat": ["ko0", "ko1", "ko2"],
        "despill": True,
    },
    "heroField": {
        "file": "hero.png",
        "cols": 7,
        "rows": 4,
        "names": HERO,
        "ground": "row",
        "own": ["ko0", "ko1", "ko2"],
        "flat": ["ko0", "ko1", "ko2"],
        "scale": (5, 16),
        "step": 10,
        "only": FIELD,
        "feet": 30,
        "despill": True,
    },
    "heroWalk": {
        "file": "hero-walk.png",
        "cols": 7,
        "rows": 4,
        "names": WALK,
        "ground": "row",
        "head": WALK_HEAD,
        "flat": WALK_SIDE,
        "only": WALK_HEAD + WALK_SIDE,
        "scale": (10, 31),
        "step": 10,
        "feet": 30,
        "despill": True,
        "key_hue": 0.1,
    },
    # The FARMER's walks (ui/Villagers.ts, villagerSheets.ts), put together by
    # farmer-walk-sheet.py: a row a way as the hero's (WALK), its side to the
    # right (the game mirrors it), on the grid villagers' feet line, 28px under
    # the cell's middle. The back is drawn at 0.68 of the other two's size, so
    # it has a ratio of its own (`scales`): 59px tall from the front and 58 from
    # the side at 7/36, 57 from behind at 7/24, where its hair is as wide as the
    # front's (at 2/7, 56 and 2px narrower; 7/23, the next that leaves a cell
    # whole sheet px, stands it 60).
    # All on the body's box: a row's seven frames have one head, whose hair is
    # that box in every one, so it keeps its column through a row and a turn,
    # and sinks 1px on each foot, as drawn.
    # `step` 14: at 7/36 and 7/24 any smaller leaves half a sheet px.
    # `despill`: of the 48542 opaque texels of the sheet within two of the
    # empty, 4185 kept its green by over 0.1; none with it, (25, 107, 25) to
    # (25, 27, 25) on average. The tunic is an olive nowhere that green, and
    # packed no texel is by over 10 levels.
    "farmerWalk": {
        "file": "farmer-walk-ways.png",
        "cols": 7,
        "rows": 3,
        "names": WALK[:21],
        "ground": "row",
        "flat": WALK[:21],
        "scale": (7, 36),
        "scales": dict.fromkeys(WALK[7:14], (7, 24)),
        "step": 14,
        "feet": 28,
        "despill": True,
    },
    # The FISHER's walks (ui/Villagers.ts), put together by
    # fisher-walk-sheet.py and laid out as the FARMER's. The side is the one
    # drawn larger here (`scales`): 57px tall from every way, the front and the
    # back at 2/7, the side at 7/37. Down and up on the head as the hero's, the
    # right on its body's box: the head keeps its column within 0.2px in a row
    # and sinks 1px on each foot.
    # `despill`: of the 38049 opaque texels within two of the empty, 3539 kept
    # the green by over 0.1; none with it, (35, 113, 31) to (35, 35, 31) on
    # average, none further in.
    "fisherWalk": {
        "file": "fisher-walk-ways.png",
        "cols": 7,
        "rows": 3,
        "names": WALK[:21],
        "ground": "row",
        "head": WALK_HEAD,
        "flat": WALK_SIDE,
        "scale": (2, 7),
        "scales": dict.fromkeys(WALK_SIDE, (7, 37)),
        "step": 14,
        "feet": 28,
        "despill": True,
    },
    # The TRAVELER's walks (ui/Villagers.ts), put together by
    # traveler-walk-sheet.py and laid out as the FARMER's: its three ways are
    # drawn at one size, 59px tall at 7/36. `step` 14 as the FARMER's (at 7 the
    # cell is 49 wide, its middle between two px). Down and up on the head, the
    # right on its body's box: the head keeps its column within 0.1px down and
    # up and 0.3 to the right, and sinks 1px on each foot.
    # `despill`: of the 46296 opaque texels within two of the empty, 6548 kept
    # the green by over 0.1; none with it, (45, 117, 45) to (45, 46, 45) on
    # average, none further in: the gold, the white and the skin stay.
    # The outline ring here and in the town's entries below is AGENTS.md's
    # (an outer texel, alpha 128 and over beside one under, blended over the
    # floor behind it and within RGB 40 of it; 2px, the texel one step in as
    # well), a frame's share averaged over the frames. The floors are what the
    # town's tiles draw in each season's skin (the soil only as a strip past
    # the farm's field), at night both under NightOverlay's cast (the winter
    # town's dimmed to 219/255); the lamps and the figure's own shadow left
    # out. PATH_PALETTE's darkest speck, 0x40331f, is on no tile. The road's
    # ruts, 0x5e4c33, the worst floor the three walk on, take 0.2% of hers by
    # day, 1.6 of the FARMER's and 1.2 of the FISHER's (0.2, 2.2 and 1.7 on
    # their first sheets); at night 3-4%, but they walk home at dusk.
    "travelerWalk": {
        "file": "traveler-walk-ways.png",
        "cols": 7,
        "rows": 3,
        "names": WALK[:21],
        "ground": "row",
        "head": WALK_HEAD,
        "flat": WALK_SIDE,
        "scale": (7, 36),
        "step": 14,
        "feet": 28,
        "despill": True,
    },
    # The keepers' first sheets, a row of four each. None is packed as it is:
    # npc-stand-sheets.py draws the sheets that are (keeper_stand) on them, so
    # what is said here of their size, their outline and their ring holds
    # there.
    # The BLACKSMITH (TownScene), a row of four: a stand, its breath out, a
    # blink and a word (the gloved hand up). The stand is 408 sheet px tall,
    # the hammer's head in it, so at 4/29 it stands 56px on a map (57 with its
    # faintest edge), its grid's 28 cells and its card's 28 art px, where
    # 1/7 (the villagers' 2/7 for a sheet drawn twice as big) stands 58 and
    # 2/15 54. 4/29 leaves the feet line 28px under the middle, where the grid
    # NPCs' is, on a whole sheet px (29) at a step of 4; 3/22 and 5/36, as
    # near 56, cannot, and 7/51 does at a step of 14 with a cell 84 tall. Its
    # cells 56x64.
    # What a frame is centred on, from how far the face (brows to moustache),
    # the chest (the bib's buckles), the boots and the cap go from side to
    # side over the four frames on a map (px), and the boots' middle off the
    # cell's middle column:
    #                 face  chest  boots  cap   the boots off the middle
    #   the feet      1.5   1.6    1.5    1.3   1.5-3.0
    #   body's box    0.6   0.6    0.5    0.5   4.5-5.0
    #   the head      0.2   0.1    0.1    0.2   0.0-0.1
    # On the head: the hammer's handle ends in the lowest eighth, where the
    # feet are looked for, and its head and the raised glove pull the body's
    # box. The figure keeps its place on the sheet; idle2 and blink are drawn
    # squat, the face 12 and 10 sheet px (1.7 and 1.4px) under the stand's
    # (talk's 1 over), so a blink sits on a breath out, 0.3px over idle2's.
    # The sheet draws nothing beside a figure, so no `bare`.
    # `despill`: of the 18559 opaque px within two of the empty, 11943 kept
    # the magenta by over 0.1, none with it; packed, 719 texels with it over
    # 25 levels (682 outer) to none. 16662 move by over 4 levels, every one in
    # that rim, (73, 6, 74) to (8, 6, 8) on average: of the beard's, the
    # skin's and the leather's red (R over G and B by 30) one, a purple blend,
    # (89, 45, 57) to (77, 45, 45), and none turns green. The 69 further in,
    # in specks of 1-12 px under the ears and by the gloves, are the hair's
    # own plum shade, (70, 17, 44) and about: none over 25 levels packed.
    # That outline is 0.7px at 4/29, so its outer texels are a dark brown,
    # (16, 10, 11) by the median. Its ring (as the TRAVELER's) where it
    # stands: none by day, 0.7% at night, autumn's 2.7 and 7.8 (2px 0.8),
    # none under snow; the worst town floor 6.6% by day (the road's ruts,
    # 0x5e4c33) and 18% at night (autumn's scrub, 0x42542a; 2px 4.9).
    "blacksmithNpc": {
        "file": "npc-blacksmith.png",
        "cols": 4,
        "rows": 1,
        "names": ["idle", "idle2", "blink", "talk"],
        "ground": "row",
        "head": ["idle", "idle2", "blink", "talk"],
        "scale": (4, 29),
        "step": 4,
        "feet": 28,
        "despill": True,
    },
    # The ELDER (TownScene addNpc, npcSheets.ts), a row of four: a stand
    # (idle), its breath out (idle2), a blink and a word (talk: the mouth open,
    # the free hand raised). Its stand is 379 sheet px tall, the hair's top to
    # the boots (the staff's curl 37 under it), so at 2/13 it stands 58.3px on
    # a map, the 29 art px its card asked for and its grid's 58 (NPC_ELDER_32,
    # rows 1..29 at 2px); 3/20 is 56.9, 5/33 57.4. Its cells 56x64 at a step
    # of 4 (at 2 the feet line can fall half a sheet px off), the feet 28px
    # under the middle, where its grid's were (its shadow, npcSheets.ts
    # NPC_FEET), its top 30px over it as the grid's.
    # The four are one figure set in the sheet's four quarters (443.5 sheet px
    # apart, each within 0.5 of it): the eyes, the mouth and the raised hand
    # change, and the redrawing's own noise along every line. What a frame is
    # centred on, from how far the face (the eyes to the beard), the head with
    # its hair and the torso sit off the stand's in idle2, blink and talk
    # (sheet px, each part's best match; a sheet px is 0.15px here):
    #            face      head+hair   torso
    #   head     1 0 0     1 1 0       0 1 0
    #   feet     0 2 0     0 1 0       1 1 0
    #   flat     1 1 13    1 0 13      0 0 13    (talk's hand widens its box)
    # On the head (`head`): packed, the head within 0.1 texel of the stand's,
    # the torso 0.2. idle2's breath out moves 31 of the stand's 1906 texels by
    # over 30 of 255, most of them in the eyes' rows: the shoulders the card
    # asked to drop do not, on a map.
    # `despill`: of the 17233 opaque px within two of the empty, 5682 kept the
    # sheet's green by over 0.1; none with it. 9231 move by over 4 levels of
    # 255, every one in that rim, (4, 53, 4) to (4, 5, 4) on average: none of
    # the 41990 white of the hair and beard or the 67457 purple of the robe
    # (none of either on the rim). The 133 that stay green further in, specks
    # of 1-22 px in the hair's gaps and by the staff hand, are the sheet's own.
    # The outline packs near black (9, 8, 7 by the median). Its ring (as the
    # TRAVELER's) where it stands: none by day, 2.5% at night, autumn's 0.2
    # and 3.6, none under snow; the worst town floor 2.5% by day (the road's
    # ruts, 0x5e4c33) and 9.1% at night (the scrub, 0x185137; 2px 1.3). On its
    # spot the hero's walk loses none by day, 0.4% at night (autumn's 0.1 and
    # 0.5), its grid none.
    "elderNpc": {
        "file": "npc-elder.png",
        "cols": 4,
        "rows": 1,
        "names": ["idle", "idle2", "blink", "talk"],
        "ground": "row",
        "head": ["idle", "idle2", "blink", "talk"],
        "scale": (2, 13),
        "step": 4,
        "feet": 28,
        "despill": True,
    },
    # The ARENA master (TownScene; its grid npcs.ts NPC_ARENA_32), a row of
    # four: a stand, its breath out, a blink and a word with a hand up. Its
    # stand is 413 sheet px tall, so at 8/57 it stands 58px on a map, as tall
    # as its grid (29 cells, the 29 art px its card asked for), 39 wide for the
    # grid's 40; 1/7 makes it 59, and 7/50 58 too in a cell of 42x84 (a step
    # of 14). Its cells 48x72 at a step of 8 (a multiple of 8 is whole sheet
    # px at 8/57, the feet line too), its feet 28px under the middle, where
    # the grid NPCs' are.
    # The four are drawn alike to a sheet px: on its feet (the default), its
    # body's box or its head, the face, the body (45-80% of its height down)
    # and the feet go 0.14px from side to side over the row, the eyes 0.25. On
    # its feet the boots stand within 0.5px of the cell's middle column, the
    # face (turned three quarters) 2.5px left of it. The cape's hem is the
    # box's width in every frame, so the hand up moves nothing.
    # `despill`: of the 17264 opaque px within two of the empty, 7814 kept the
    # sheet's magenta by over 0.1, none with it; packed, 601 texels with
    # magenta over 25 levels (484 of the 730 outer) to 58, none outer. The
    # outline's blends move, (72, 5, 70) to (11, 5, 9) on average: none of the
    # gold trim and blond hair (155570 px), 5 of the cape's blue (48619 with
    # green over 25) and its violet blend into the outline (136, (107, 5, 145)
    # to (5, 5, 43)); none turns green. The 58 left, further in, (82, 38, 74),
    # are its own purple: the cape's lining by the legs and the belt beside
    # the buckle. The arc beside the hand up is the sheet's own thin dark line
    # drawn into the magenta (82-150 red and blue, 1-4 green); it goes dark as
    # the outline does.
    # Its hair's outline is 3-4 sheet px, half a texel at 8/57 (1/7 alike),
    # so the hair's rim packs brown ((97, 63, 39) where it meets the ground).
    # Its ring (as the TRAVELER's) where it stands: none by day, 1.2% at
    # night, autumn's 2.9 and 21% (2px 1.5), none under snow; the worst town
    # floor 18% by day (the road's ruts, 0x5e4c33) and 33% at night (autumn's
    # scrub, 0x42542a; 2px 6.3).
    "arenaNpc": {
        "file": "npc-arena.png",
        "cols": 4,
        "rows": 1,
        "names": ["idle", "idle2", "blink", "talk"],
        "ground": "row",
        "scale": (8, 57),
        "step": 8,
        "feet": 28,
        "despill": True,
    },
    # The HUNTER (TownScene; its grid npcs.ts NPC_HUNTER_32), a row of four: a
    # stand, its breath out, a blink and a word with a hand up. Its stand is
    # 379 sheet px tall, hood to boots with the bow (the breath and the blink
    # 376), so at 2/13 it stands 58.3px on a map (packed 59, 58, 58, 59), its
    # grid's 29 cells and its card's art (29) at 2px. Its cells 52x64 at a
    # step of 4 (any even side is whole sheet px at 2/13, a multiple of 4
    # keeps the middle column on a whole one, 338 wide), the feet 28px under
    # the middle, where the grid NPCs' are.
    # What a frame is centred on, from how far the eyes' middle (the blink's
    # are shut), the head and the boots go from side to side over the four
    # frames on a map (px), and the boots' middle off the cell's middle column:
    #                         eyes  head  boots   boots off the middle
    #   the feet              0.49  0.33  0.37    2.0-2.4 to the left
    #   body's box (`flat`)   0.34  0.20  0.26    0.9-1.1 to the right
    #   the head (`head`)     0.18  0.09  0.13    0.6-0.7 to the left
    # On the head: the feet's lowest eighth spans the bow's tip and the
    # cloak's hem (110 to 359 sheet px across the stand, its boots 159-287),
    # the body's box the bow. The eyes sit 2px left of the head's middle in
    # every frame, the face turned a little to the bow, as drawn. Nothing is
    # drawn beside a figure, so no `bare`.
    # `despill`: of the 7706 opaque px with magenta over green by over 0.1,
    # 7662 within two of the empty, 44 are left; 12730 move by over 4 levels,
    # every one in that rim, (68, 7, 67) to (11, 7, 10) on average: none of
    # the hair, skin and leather, the cloak's green or the fletching's white.
    # Packed, 659 texels with magenta over 25 levels (230 outer) to none, the
    # alpha as it was. The 44 further in (1-11 px each, by the bow and its
    # string) are the sheet's own and go in the resize.
    # Its ring (as the TRAVELER's) where it stands: 0.3% by day, 2.2 at
    # night, autumn's 1.2 and 5.0 (2px 2.0), none under snow; the worst town
    # floor 3.4% by day (autumn's scrub, 0x42542a) and 12% at night (the
    # scrub, 0x185137; 2px 4.3).
    "hunterNpc": {
        "file": "npc-hunter.png",
        "cols": 4,
        "rows": 1,
        "names": ["idle", "idle2", "blink", "talk"],
        "ground": "row",
        "head": ["idle", "idle2", "blink", "talk"],
        "scale": (2, 13),
        "step": 4,
        "feet": 28,
        "despill": True,
    },
    # The SHOP girl (TownScene; its grid npcs.ts NPC_SHOP_32), a row of four: a
    # stand, its breath out, a blink and a word with a hand up. Every frame is
    # 425 sheet px tall, hairband to shoes, so at 2/15 she stands 56.7px on a
    # map (57 packed), her grid's 28 cells and her card's art (28) at 2px, 0.8
    # of the hero's 71. 7/53 packs 57 too at a step of 14, 1/8 53; 3/23 and
    # 5/38 (55 and 56) cannot leave the feet line 28px under an even cell's
    # middle on a whole sheet px. Its cells 44x64 at a step of 4: as tall as
    # the grid's texture, the feet 28px under the middle where the grid NPCs'
    # are, the middle column on a whole sheet px (330 wide).
    # What a frame is centred on, from how far the face (brow to chin, matched
    # across the frames to a sheet px, 0.13px) moves from the idle's, how many
    # texels the blink changes outside the eyes' rows, how far the face's skin
    # goes from side to side over the four frames packed (px), and the shoes'
    # middle off the cell's middle column:
    #                         face moves     blink's  skin   shoes off the middle
    #   the feet              blink 0.27px   216      0.46   0.0
    #   body's box (`flat`)   talk 0.13px    19       0.26   0.9-1.2 to the left
    #   the head (`head`)     none           21       0.13   0.5-0.8 to the left
    # On the head: the hair and the hairband keep still with the face (they
    # are drawn to sway in the breath out, 0.4px, whatever she is set on).
    # `bare`: the talk draws a yellow "!" of three strokes 11 sheet px off the
    # raised hand (2280 px), a speck it took; packed without it (a map draws
    # no effects of its own), its box is the idle's width (306 sheet px for
    # 358), the hand and the hair whole.
    # `despill`: of the 14183 opaque px within two of the empty, 4853 kept the
    # green by over 0.1, none with it; 8700 move by over 4 levels, every one in
    # that rim, (2, 36, 1) to (2, 2, 1) by the median: none of the lavender
    # band, the blue dress, the white apron or the skin. Packed, 251 texels with
    # green over 25 levels (243 outer) to none. The 12 px further in that stay
    # green (specks of 1-4 px by the hair's left and the shoes) are the sheet's
    # own and go in the resize.
    # Her ring (as the TRAVELER's) where she stands: none by day, 2.2% at
    # night, autumn's 0.0 and 2.7, none under snow; the worst town floor 2.5%
    # by day (the road's ruts, 0x5e4c33) and 7.5% at night (autumn's scrub,
    # 0x42542a; 2px 2.7).
    "shopNpc": {
        "file": "npc-shop.png",
        "cols": 4,
        "rows": 1,
        "names": ["idle", "idle2", "blink", "talk"],
        "ground": "row",
        "head": ["idle", "idle2", "blink", "talk"],
        "bare": ["talk"],
        "scale": (2, 15),
        "step": 4,
        "feet": 28,
        "despill": True,
    },
    # The GUARD (TownScene addNpc; its grid npcs.ts NPC_GUARD_32), a row of
    # four: a stand, its breath out, a blink and a word with a hand up. Each
    # is 458 sheet px tall, the plume's top to the boots (the spear's tip 41
    # under it), so at 8/61 it stands 60px on a map (packed 60 in every
    # frame), its grid's 30 cells (crest to boots, the spear under the crest
    # there too) and its card's art (30) at 2px; the helmet to the boots, the
    # plume left out, is 54px for the grid's 56. Its face, 15px across, is
    # the FARMER's and the TRAVELER's. 2/15 stands 61 and 4/31 59; 8/61 leaves
    # the feet line 28px under the middle, where the grid NPCs' is, on a whole
    # sheet px (61) at a step of 8, where 7/53 (60px) needs 14 and a cell 84
    # tall. Its cells 48x72.
    # What a frame is centred on, from how far the face, the eyes' middle (the
    # blink's are shut), the belt's buckle and the boots go from side to side
    # over the four frames on a map (px), and the boots off the middle column:
    #                         face  eyes  buckle  boots   boots off the middle
    #   the feet              0.0   0.35  0.5     0.0     2.0 to the right
    #   body's box (`flat`)   1.0   1.43  1.5     0.0     1.0 to the right
    #   the head (`head`)     0.0   0.68  0.5     0.5     0.0-0.5
    # On the feet: the spear's butt stands in the lowest eighth beside the
    # boots (111-138 and 144-315 sheet px across the stand) and keeps its
    # place in every frame, so the face stays on the middle column (0.5px
    # off it); the word's raised hand pulls the body's box.
    # `bare: ["talk"]`: the word's yellow "!" beside the hand (46x55 sheet px,
    # 1531 px), an effect the game does not draw (the cards' NO_EFFECTS). The
    # hand and the spear keep every px.
    # `despill`: of the 23718 opaque px within two of the empty, 9052 kept the
    # green by over 0.1, none with it; 14621 move by over 4 levels, every one
    # in that rim, (4, 54, 3) to (4, 5, 3) on average: none of the plume's
    # red, the armour's steel blue, the gold, the skin or the spearhead's
    # silver. Packed, 425 texels with green over 25 levels (337 outer) to 12,
    # none outer: smudges the generator left inside the figure, 3-15 sheet px
    # from the empty where the despill does not reach: 7 texels of dark olive
    # on the helmet's right in the word (x 41-42, y 26-29 of its cell), 3
    # between the breath out's legs and 2 by the spear under the blink's hand.
    # `key_hue` erases them (smudges(): 2655 px, every one green over red and
    # blue before the despill or under half alpha); none is left packed with
    # green over 10 levels, and every frame keeps its extent, 1-12 texels of
    # its 1783-1816 gone.
    # The outline, 7 sheet px, is 0.9px at 8/61, so its outer texels are a
    # dark grey-brown, (22, 16, 18) by the median. Its ring (as the
    # TRAVELER's) where it stands: 1.0% by day, 11% at night (2px 0.2),
    # autumn's 0.4 and 7.1, under snow 0.1 at the most; the worst town floor
    # 6.1% by day (autumn's scrub, 0x42542a) and 26% at night (the scrub,
    # 0x185137; 2px 3.7).
    "guardNpc": {
        "file": "npc-guard.png",
        "cols": 4,
        "rows": 1,
        "names": ["idle", "idle2", "blink", "talk"],
        "ground": "row",
        "bare": ["talk"],
        "scale": (8, 61),
        "step": 8,
        "feet": 28,
        "despill": True,
        "key_hue": 0.1,
    },
    # The GAMBLER (TownScene addNpc; its grid npcs.ts NPC_GAMBLER_32), a row of
    # four: a stand, its breath out, a blink and a word with a hand up. Its
    # stand is 457 sheet px tall, the hat's top to the boots (the others 456),
    # so at 8/61 it stands 60px on a map (packed 60 in every frame), its
    # grid's 30 cells and its card's art (30) at 2px: the GUARD's ratio (458
    # sheet px, 30 too). 2/15 stands 61, 4/31 59; 3/23 (59.6) leaves no feet
    # line 28px under an even cell's middle on a whole sheet px.
    # Its eyes sit lower under the hat than the grid's (their middle 49% of
    # its height down for 42%, the hat's brim 34% for 33%), 30.6px over its
    # feet for 35: matched on that it would be 3/20, 69px tall (0.97 of the
    # hero's 71). The NPC sheets draw one face (56-58 sheet px between the
    # eyes), so at 8/61 its eyes are 7.6px apart, the GUARD's 7.5 and the
    # BLACKSMITH's 8.0. Its cells 56x72 at a step of 8 (whole sheet px at
    # 8/61, the feet line too), the feet 28px under the middle where the grid
    # NPCs' are: the hat's top 32px over the middle, as the grid's, on the
    # foot of the tent it keeps (WORKPLACES; its tag is over the tent's roof,
    # 100px over the hat. A tag 48px over the middle would clear it by 3px).
    # What a frame is centred on, from how far the face (its skin between the
    # brim and the chin), the brooch, the belt's buckle and the boots go from
    # side to side over the four on a map (px), and the boots and the face
    # off the cell's middle column:
    #                         face  brooch  buckle  boots   boots  face
    #   the feet              0.29  0.39    0.74    0.13    0.0    2.8 left
    #   body's box (`flat`)   0.15  0.26    0.87    0.20    1.1    1.7 left
    #   the head (`head`)     0.16  0.34    0.87    0.13    0.3    3.0 left
    # A sheet px is 0.13px here, so the four are drawn alike (the face moves
    # 0.15px at most a frame, the buckle's 0.74 the word's sleeve over it). On
    # its feet (the default), which stand on the middle column over its
    # shadow; the face sits left of them as drawn, the hat's tip leaning
    # right. Nothing is drawn beside a figure, so no `bare`.
    # `refill` (see `refilled`): 2015 px of the irises, the brooch's gem, the
    # potion's pink and the hat band's light back to whole, 108 of them from
    # under half alpha; packed, the eye texels the key left 74-95% opaque and
    # the despill greyed ((94, 75, 90) in the stand's right eye) are opaque
    # and violet ((175, 56, 172) there), 152 texels inside the figures under
    # alpha 250 for 200. 0.25 sits between the gaps (0.194 at most) and the
    # figure's own (0.295 and over); the blink keeps two of its own keyed, a
    # pink lock drawn in the magenta itself (0.061) and a curl's eye (0.198),
    # a texel or less each.
    # `despill`: of the 22564 opaque px within two of the empty, 9933 kept
    # the sheet's magenta by over 0.1, none with it; packed, 555 of the 1209
    # rim texels magenta (green under a quarter of red and blue) to none.
    # 15997 px move by over 4 levels, all in that rim: of the 15344 by the
    # outside 93% are the outline's blend, (63, 3, 62) to (8, 3, 7). Of the
    # hat's and the coat's purple (68217 px) 41 go grey, all by the outside,
    # of the pinks (17296) 56, 16 of them by the gaps in the hair.
    # Its ring (as the TRAVELER's) where it stands: none by day, 0.5% at
    # night, autumn's 0.0 and 5.6, none under snow; the worst town floor 5.3%
    # by day (the road's ruts, 0x5e4c33) and 21% at night (autumn's scrub,
    # 0x42542a; 2px 6.8), the ruts 16% (2px 10).
    "gamblerNpc": {
        "file": "npc-gambler.png",
        "cols": 4,
        "rows": 1,
        "names": ["idle", "idle2", "blink", "talk"],
        "ground": "row",
        "scale": (8, 61),
        "step": 8,
        "feet": 28,
        "despill": True,
        "refill": 0.25,
    },
    # The PEDDLER (ui/Peddler.ts, in the fields; its grid npcs.ts
    # NPC_PEDDLER_32), a row of four: a stand, its breath out, a blink and a
    # word with the right hand up. The stand is 373 sheet px tall, the
    # bandana's top to the boots (the others 369-370, the idle's head drawn
    # 3-4 sheet px higher), so at 8/53 it stands 56.3px on a map (packed 56 in
    # every frame), its grid's 28 cells and its card's art (28) at 2px. 2/13
    # stands 57.4, 4/27 55.3; a ratio of 3 or 5 (3/20 56.0, 5/33 56.5) leaves
    # no feet line 28px under an even cell's middle on a whole sheet px. Its
    # cells 48x72 at a step of 8 (whole sheet px at 8/53, the feet line too),
    # the feet 28px under the middle, where the grid NPCs' are. The sheet
    # draws him mirrored from the grid: the potion in the hand on the left,
    # the pack on the right.
    # What a frame is centred on, from how far the face (its skin from the
    # brows to the chin, matched across the frames), the bandana, the torso,
    # the belt's buckle and the boots go from side to side over the four on a
    # map (px), what of it the breath (idle to idle2) moves, and the boots
    # off the cell's middle column:
    #                       face  bandana  torso  buckle  boots  breath    boots off
    #   the feet            0.31  0.38     0.60   0.75    0.81   0.04-0.63  -0.7..+0.1
    #   body's box (`flat`) 0.34  0.76     0.07   0.16    0.27   0.02-0.75  -2.6..-2.3
    #   the head (`head`)   0.41  0.08     0.71   0.86    0.94   0.06-0.94  -3.0..-2.1
    # (the breath's least and most of those five.) On its body's box: the
    # face sways as little as on the feet, and the torso, the buckle and the
    # boots keep still, where on the feet they slide 0.4-0.6px at every
    # breath: the idle's lowest eighth starts 7 sheet px further right (the
    # left boot's toe), which moves the anchor and not the boots. The idle
    # alone draws its head 2 (the face) to 5 (the bandana) sheet px right of
    # the others', so the head, not the body, moves at a breath. The boots
    # stand 2.3-2.6px left of the middle (the shadow is 40 wide); the field
    # peddler turns to the hero, a flip that carries them 3-5px across, all
    # inside the shadow, so they stay.
    # Nothing is drawn beside a figure, so no `bare`.
    # `refill` (see `refilled`): the potion's liquid is the magenta's own hue,
    # (197, 68, 141) on average, 0.40-0.50 from it, so the key took 158-288
    # of its 1027-1054 px a frame part way, 74-185 of them in holes closed by
    # the glass; packed with the despill alone they showed the ground through
    # the liquid (1-7 texels a frame under alpha 250). It takes back 586 px
    # whole (583 in the potions, 2 of the bandana's knot in the word, 1 of
    # a hair lock), none from under half alpha; packed, every potion texel is
    # opaque. 0.35 sits between the gaps (a hair strand's in the blink 0.314,
    # the knot's 0.210) and the potion (0.396 and over). Not `key_hue`: it
    # would erase the potion (spill over 0.1 in its 1140-1180 px a frame).
    # `despill`: of the 15107 opaque px within two of the empty, 6529 kept the
    # sheet's magenta by over 0.1, none with it; 10608 move by over 4 levels,
    # every one in that rim, (72, 5, 69) to (12, 5, 9) on average, 10033 of
    # them the outline's blend (green under 20). Of the potion's liquid 57 of
    # 2380 px move (22 grey, where it meets the glass's edge), of the
    # bandana's red 7 of 59031; none of the eyes' blue, the skin, the white,
    # the hair or the leather. Packed, 650 texels with magenta over 25 levels
    # (197 of the 752 outer) to 116, none outer: the potion's own pink (22-26
    # a frame, (195, 64, 134)) and a texel of the idle's crimson hair lock
    # ((89, 17, 47); 40 px of the sheet's own (165, 38, 87) in the hair by the
    # left cheek, past the despill's reach). The outline packs (33, 13, 15)
    # by the median, (50, 13, 32) without the despill.
    # Its ring (as the TRAVELER's) on the floors the four fields draw (their
    # tile layers and floor images), times each scene's NightOverlay factor
    # at 12:00 and 23:00 (the cave and the crater dim all day; lamps left
    # out), on his spots (levels.ts *_PEDDLER_POS): the cave 54% by day and
    # 84% at night (2px 28 and 51), the forest 3.8 and 37% (autumn's 2.8 and
    # 35, none under its winter snow), the snow field none, the crater 15 and
    # 56% (2px 4.7 and 29). A field's worst floor of those covering 1% of its
    # ground or more: the cave's 0x312d2a 81% and 92%, the forest's 0x263f2a
    # 23 and 76%, the crater's 0x2c2527 79% by day and 0x47291f 91% at night,
    # the snow's 0x988c80 0.4%. The NPC sheets draw their outline a texel wide
    # at their map size (7 sheet px here, the GUARD's and the ELDER's too),
    # and the resize mixes it with what is inside it, where the cave's
    # monsters draw theirs 2-4 texels wide and pack it near black: on his cave
    # spot the SLIME, the GOBLIN and the BAT lose 11-15% by day and 26-32% at
    # night, the hero's walk 11 and 24, his grid none. The full sheet he packs
    # now has its outline as dark as drawn (`outline`), and loses as they do.
    "peddlerNpc": {
        "file": "npc-peddler.png",
        "cols": 4,
        "rows": 1,
        "names": ["idle", "idle2", "blink", "talk"],
        "ground": "row",
        "flat": ["idle", "idle2", "blink", "talk"],
        "scale": (8, 53),
        "step": 8,
        "feet": 28,
        "despill": True,
        "refill": 0.35,
    },
    "king": {
        "file": "king-slime.png",
        "cols": 4,
        "rows": 2,
        "names": BOSS,
        "flat": BOSS,
    },
    # The TROLL KING's, the MOSS GOLEM's and the FLAME DRAKE's `despill`: of
    # the 32137, 28043 and 44926 opaque texels within two of the empty, 14393,
    # 13063 and 8920 kept their sheet's blue, blue and green by over 0.1; none
    # with it. All but 112 of the 77364 that move by over 4 levels of 255 are
    # the outlines': the two navy ones to black at the rim, as the GOBLIN's,
    # their inside still navy, the FLAME DRAKE's (3, 44, 10) to (3, 10, 10).
    # The FLAME DRAKE's `key_hue`: the green left between its head and its
    # wings (back), over its tail and by its claws erased; its reds and golds
    # never have green over red.
    "troll": {
        "file": "troll-king.png",
        "cols": 4,
        "rows": 2,
        "names": BOSS,
        "scale": TROLL_BATTLE,
        "despill": True,
    },
    "mossGolem": {
        "file": "moss-golem.png",
        "cols": 4,
        "rows": 2,
        "names": BOSS,
        "despill": True,
    },
    "flameDrake": {
        "file": "flame-drake.png",
        "cols": 4,
        "rows": 2,
        "names": BOSS,
        "despill": True,
        "key_hue": 0.1,
    },
    # The GLACIER GOLEM, the MOSS GOLEM's twin in ice, drawn at its size (334
    # sheet px tall at rest for the moss golem's 327, its wound-up fist 354
    # for 359) and set as it is: at 5/8, on its feet.
    # `despill`: of the 34879 opaque texels within two of the empty, 11000
    # kept the sheet's magenta by over 0.1; none with it. 24486 move by over
    # 4 levels of 255, every one in that rim: its ice and stone never have
    # red and blue over green. `key_hue`: the 192 it left magenta, further in,
    # erased with the dark violet round them (under its arm at rest, in its
    # wind-up's crystals and its rage's).
    "iceGolem": {
        "file": "glacier-golem.png",
        "cols": 4,
        "rows": 2,
        "names": BOSS,
        "despill": True,
        "key_hue": 0.1,
    },
    "slime": {
        "file": "slime.png",
        "cols": 4,
        "rows": 2,
        "names": BOSS,
        "scale": SLIME_BATTLE,
        "despill": True,
    },
    "goblin": {
        "file": "goblin.png",
        "cols": 4,
        "rows": 2,
        "names": BOSS,
        "scale": GOBLIN_BATTLE,
        "despill": True,
    },
    # The CURSED GOBLIN, the GOBLIN's jackpot twin in the cave, drawn at its
    # size (its eyes 172 sheet px over its feet at rest, the GOBLIN's 173;
    # 264 tall, 269) and set at its ratio: 102px tall at rest, its eyes 67
    # over the ground as the GOBLIN's, and 103 wide with its club (110). Its
    # limbs, club and outline are drawn thinner, 0.8 times the GOBLIN's
    # texels (6110; 7657). A rare one and a seal's keeper are fought alone
    # (pack.ts rollPack), so it meets no neighbour and no plate. The tallest
    # it gets is its raised club (charge, 324 sheet px, 125px; the GOBLIN's
    # 339 and 131), 6px under the GOBLIN's for its blow's cue; the one
    # drawn again for it (REDRAWN) is 122px.
    # On its feet, as the GOBLIN: its low swing (attack) brings its eyes 20px
    # toward the hero and 13 down at contact (the GOBLIN's 16 and 2), the
    # club's head 94px ahead of its feet (88).
    # `despill`: of the 30204 opaque texels within two of the empty, 6208
    # kept the sheet's green by over 0.1; none with it. 10859 move by over 4
    # levels of 255, every one in that rim, (3, 53, 11) to (3, 11, 11) on
    # average: its violets, its greys and its hurt's gold ticks never have
    # green over red and blue. The 59 that stay green, further in, are the
    # sheet's own (gaps between an arm and its body: 8 texels of the battle
    # sheet, none on a map).
    "cursedGoblin": {
        "file": "cursed-goblin.png",
        "cols": 4,
        "rows": 2,
        "names": BOSS,
        "scale": GOBLIN_BATTLE,
        "despill": True,
    },
    "bat": {
        "file": "bat.png",
        "cols": 4,
        "rows": 2,
        "names": BOSS,
        "flat": BOSS,
        "scale": BAT_BATTLE,
        "despill": True,
    },
    "wasp": {
        "file": "wasp.png",
        "cols": 4,
        "rows": 2,
        "names": BOSS,
        "ground": "row",
        "flat": BOSS,
        "scale": WASP_BATTLE,
        "despill": True,
        "key_hue": 0.1,
    },
    # The SILVER WASP, the WASP's jackpot twin in steel, drawn at its size
    # (its texels 0.98 times the WASP's over the eight frames at one ratio,
    # 1.01 at rest) and set at its ratio, as the GOLDEN SLIME is at the
    # SLIME's: 108px tall and 106 wide at rest (the WASP 99 and 103; its
    # wings are drawn 23 sheet px higher at rest and lower in its wind-up,
    # 99px for the WASP's 112), the same size beside the WASP's roamers on
    # a map. A rare is fought alone (pack.ts rollPack; its seal's keeper
    # too), so no plate holds its top as the WASP's is held: at rest it
    # hangs from y 392 (BattleScene FLY_LIFT) to 284, 275 at the top of its
    # hover (the WASP's 283). That is the tallest it gets: its wind-up at
    # its blow's cue (charge, drawn up x1.1 and leant back, BattleScene
    # FOE_REAR_SHAPE) reaches y 282 where the WASP's raised wings reach 267,
    # its dart 274 and its hurt 276, far under the foe window (to y 202).
    # Its outline 8 sheet px by one measure where the WASP's is 10, 2.8px.
    # `flat`, every frame centred on its whole span, as the WASP's: its eye
    # keeps its place from idle to idle2, draws back 5px in the wind-up
    # (charge) and leads 10 in the dart (attack). Set on what stands in its
    # lowest eighth (a leg, the sting's tip) the eye went 17px from side to
    # side every breath, and on a map its side's 5 from the front's.
    # `ground`, a row's frames on one line, as the WASP's: the eye stands
    # 52, 45, 44 and 36px over the top row's line (idle to attack); each on
    # its own lowest row the dart's sank 3px more, and on a map its side's
    # face went 3px under the front's (2 over on the line).
    # `despill`: of the 12789 opaque texels within two of the empty, 505
    # kept the sheet's green by over 0.1; 4 with it. 2927 move by over 4
    # levels of 255, all but 19 in that rim, (2, 25, 11) to (2, 8, 11) on
    # average; its wings' pale blue does not (138, 181, 223 on average
    # before and after, 3 of 19374 texels at their very edge). `key_hue`: the
    # 17 it left green erased, under its jaw and between its front legs in the
    # wind-up (14, at the cue), 2 in its dart, 1 in its rage. At 0.15: 0.1
    # took a bite of the outline of its hurt's gold tick.
    "silverWasp": {
        "file": "silver-wasp.png",
        "cols": 4,
        "rows": 2,
        "names": BOSS,
        "ground": "row",
        "flat": BOSS,
        "scale": WASP_BATTLE,
        "despill": True,
        "key_hue": 0.15,
    },
    "wolf": {
        "file": "wolf.png",
        "cols": 4,
        "rows": 2,
        "names": BOSS,
        "ground": "row",
        "own": ["hurt", "rage", "side", "back"],
        "flat": ["attack"],
        "scale": WOLF_BATTLE,
        "despill": True,
        "key_hue": 0.1,
    },
    "spider": {
        "file": "spider.png",
        "cols": 4,
        "rows": 2,
        "names": BOSS,
        "flat": BOSS,
        "scale": SPIDER_BATTLE,
        "despill": True,
    },
    "orc": {
        "file": "orc.png",
        "cols": 4,
        "rows": 2,
        "names": BOSS,
        "scale": ORC_BATTLE,
        "despill": True,
    },
    "wisp": {
        "file": "wisp.png",
        "cols": 4,
        "rows": 2,
        "names": BOSS,
        "ground": "row",
        "flat": BOSS,
        "scale": WISP_BATTLE,
        "despill": True,
    },
    "frostMoth": {
        "file": "frost-moth.png",
        "cols": 4,
        "rows": 2,
        "names": BOSS,
        "ground": "row",
        "flat": BOSS,
        "scale": FROST_MOTH_BATTLE,
        "despill": True,
        "key_hue": 0.1,
    },
    # The AURORA MOTH, the FROST MOTH's jackpot twin, drawn at its size (287
    # sheet px tall at rest for 282, 293 wide for 286, its texels 0.96 times
    # the FROST MOTH's at rest at one ratio, 0.95 over the eight frames) and
    # set at its ratio, as the GOLDEN SLIME is at the SLIME's: 100px tall and
    # 102 wide at rest (the FROST MOTH 98 and 100), the same size beside the
    # frost moths it roams among on a map. A rare is fought alone (pack.ts
    # rollPack; its seal's keeper too), so no plate holds its top: at rest it
    # hangs from y 392 (BattleScene FLY_LIFT) to 292, 284 at its hover's top.
    # Its wind-up (charge) is drawn lower than its rest (92px), its top about
    # y 287 at the blow's cue (drawn up x1.1 and leant back, BattleScene
    # FOE_REAR_SHAPE) at the hover's top, far under the foe window (to y 202)
    # and the bubble's band (from 208).
    # `flat`, every frame centred on its whole span, as the FROST MOTH's: its
    # eye draws back 10 sheet px (3px) in the wind-up and leads 7 (2px) in
    # the dart (attack), 6 between idle and idle2. Its hurt's two ticks over
    # its head pull that frame's span 25 toward the hero; set on its feet,
    # the abdomen's tip and a hind wing in the lowest eighth, it went 41, and
    # on a map its side's eye 18 from the front's (3 on its span).
    # `ground`, a row's frames on one line, as the FROST MOTH's: the eye
    # stands 124, 104, 93 and 99 sheet px over the top row's line (idle to
    # attack, the idle's wings beaten up); on its own lowest row the
    # wind-up's sank 8 more, and on a map its side's face went 46 under the
    # front's (8 over on the line).
    # `despill`: of the 28643 opaque texels within two of the empty, 5162
    # kept the sheet's green by over 0.1; none with it. 8512 move by over 4
    # levels of 255, every one in that rim, (2, 66, 24) to (2, 24, 24) on
    # average: its violet outline never has green over red and blue. 60 of
    # them are light, the sheet's green blended in the slits between an
    # antenna and a wing (its rage, its wind-up), (53, 198, 128) in the sheet.
    # The 25067 with green over red and blue by over 0.1 further in are its
    # wings' own mint, (128, 232, 195) on average; 2 are the sheet's green.
    "auroraMoth": {
        "file": "aurora-moth.png",
        "cols": 4,
        "rows": 2,
        "names": BOSS,
        "ground": "row",
        "flat": BOSS,
        "scale": FROST_MOTH_BATTLE,
        "despill": True,
    },
    "fireImp": {
        "file": "fire-imp.png",
        "cols": 4,
        "rows": 2,
        "names": BOSS,
        "flat": ["attack"],
        "scale": FIRE_IMP_BATTLE,
        "despill": True,
        "key_hue": 0.1,
    },
    # The GILDED IMP, the FIRE IMP's jackpot twin, drawn at its size (its
    # texels 51508 at rest at one ratio, the FIRE IMP's 53179; 284 sheet px
    # tall for 278, 314 wide for 316) and set at its ratio: 126px tall and
    # 139 wide, the FIRE IMP's 124 and 141. A rare is fought alone (a runner
    # or a seal's keeper, pack.ts rollPack), so it meets no neighbour.
    # `flat` for its swoop (attack), as its twin's: drawn off the ground (its
    # lowest row 9-18 sheet px over the rest of its row's), its claws and its
    # trailing foot both in its lowest eighth. Set on them it stood 2px back
    # of its span; centred on that its eyes lead the idle's by 13px (28 sheet
    # px), the FIRE IMP's head 12.
    # `despill`: of the 36077 opaque texels within two of the empty, 11248
    # kept the sheet's blue by over 0.1; none with it. 24771 move by over 4
    # levels of 255, every one in that rim, its outline's (1, 1, 39) to
    # (1, 1, 1) on average: its golds, its wings' orange and its horns' ivory
    # never have blue over red and green, and none of its eyes' 2110 cyan
    # texels is in the rim. The 414 that stay blue, further in, are the
    # sheet's own: its eyes' cyan and teal rims (188) and specks of the blue
    # drawn between a wing and an arm. Packed, 5222 of the battle sheet's
    # texels were blue-rimmed without it and 22 with it (611 and 1 on the
    # map's).
    "gildedImp": {
        "file": "gilded-imp.png",
        "cols": 4,
        "rows": 2,
        "names": BOSS,
        "flat": ["attack"],
        "scale": FIRE_IMP_BATTLE,
        "despill": True,
    },
    # The GOLDEN SLIME, the SLIME's jackpot twin, drawn at its size (its
    # texels 8246 at rest at one ratio, the SLIME's 8355) and set at its
    # ratio: 110px tall, its drop's point 5px over the SLIME's head, and 109
    # wide. A rare is fought alone (pack.ts rollPack), so it meets no
    # neighbour.
    # `bare`: its side is drawn mid-hop, 30 sheet px over its row with two
    # ticks under it for the landing. A map holds that picture as long as it
    # walks to a side, so it is packed without the ticks and on its own
    # lowest row, on the ground as the SLIME's side is.
    # `flat` for its lunge (attack): set on the feet in its lowest eighth,
    # the tail it trails, its front went 65px further ahead than at rest;
    # centred on its span, the beads behind it included, 23.
    # `despill`: of the 16993 opaque texels within two of the empty, 4127
    # kept the sheet's blue by over 0.1; none with it. 8020 move by over 4
    # levels of 255, every one in that rim, its outline's (7, 2, 48) to (7,
    # 2, 7) on average: its golds never have blue over red and green. The 60
    # that stay blue, further in, are the sheet's own specks (22 in its
    # lunge, 17 in its hurt).
    "goldSlime": {
        "file": "golden-slime.png",
        "cols": 4,
        "rows": 2,
        "names": BOSS,
        "bare": ["side"],
        "flat": ["attack"],
        "scale": SLIME_BATTLE,
        "despill": True,
    },
    # The MAGMA SLIME, the SLIME's twin in lava, drawn as the GOLDEN SLIME is
    # (the same eight poses, the same layout) and at the SLIME's size: its
    # texels at rest 8366 at one ratio, the SLIME's 8355, so set at its ratio,
    # 107px tall and 113 wide with its rim (the SLIME 105 and 115). The
    # volcano's packs have it (pack.ts FIELD_FOES): in one of five (FOE_XS,
    # 108px apart) it is 5px into each neighbour at rest, the SLIME 7. Its
    # head at rest at y 349 on the ground, 357 in a front row (FRONT_ROW_DROP)
    # and 333 in a back row, far under the plates' 294; the tallest it gets in
    # a fight is its rest with its breath (4px), its wind-up (charge, 85px)
    # drawn up x1.1 at the cue.
    # On a map at 5/21 it is 53px tall and 56 wide (the SLIME 52 and 57), its
    # back 58 with its tip up (28px over the middle, 12 under the "!").
    # `bare`: its side is drawn mid-hop, 41 sheet px over its row's line (the
    # hurt's and the rage's) with two ticks under it for the landing, packed
    # without them and on its own lowest row, as the GOLDEN SLIME's.
    # `flat` for its lunge (attack): set on the feet in its lowest eighth, the
    # tail it trails, its front went 64px further ahead than at rest in a cell
    # 260px wide; centred on its span, the beads behind it included, 25 (180).
    # `despill`: of the 17580 opaque texels within two of the empty, 4387 kept
    # the sheet's blue by over 0.1; none with it. 7405 move by over 4 levels
    # of 255, every one in that rim, its outline's (9, 2, 55) to (9, 2, 9) on
    # average: its reds and yellows never have blue over red and green. The 58
    # that stay blue, further in, are the sheet's own specks (16 in its rage,
    # 14 in its side, 11 in its lunge). Its near-black outline keeps 40 from
    # the volcano's floors (ASH_PALETTE, SCORCH_PALETTE) and the ABYSS's: at
    # most 1.9% of a map frame's rim under it (its side on the scorch's dark),
    # 0.5 two px deep, where the FIRE IMP's is 19.7 and the SALAMANDER's 15.1.
    "magmaSlime": {
        "file": "magma-slime.png",
        "cols": 4,
        "rows": 2,
        "names": BOSS,
        "bare": ["side"],
        "flat": ["attack"],
        "scale": SLIME_BATTLE,
        "despill": True,
    },
    "yeti": {
        "file": "yeti.png",
        "cols": 4,
        "rows": 2,
        "names": BOSS,
        "scale": YETI_BATTLE,
        "despill": True,
        "key_hue": 0.1,
    },
    "salamander": {
        "file": "salamander.png",
        "cols": 4,
        "rows": 2,
        "names": BOSS,
        "scale": SALAMANDER_BATTLE,
        "despill": True,
    },
}

# A boss roaming a map (src/sheetMonsters.ts): its front, side and back at the
# map hero's 5/16, so the two stand as the sheets draw them beside each other
# (as the battle has them at 5/8): 88-112px tall, where the 48-cell grids it
# stands in for were 82-86. Its feet 50px under the cell's middle, where the
# grids' (96px, their feet on the bottom row) were within 2px: the hit box
# (sceneCommon addRoamer) is set about that middle. A multiple of 5, as a
# cell's every side at 5/16 must be whole sheet px.
BOSS_FIELD = ["idle", "side", "back"]
# Its bestiary icon (ui/BestiaryUI.ts): the idle at 1/8, centred on its body,
# 38-48px a side: no more than the grids' 96px at the panel's half (48px).
BOSS_ICON = ["idle"]
for _boss in ("king", "troll", "mossGolem", "flameDrake", "iceGolem"):
    SHEETS[f"{_boss}Field"] = {
        **SHEETS[_boss],
        "scale": (5, 16),
        "step": 10,
        "only": BOSS_FIELD,
        "feet": 50,
    }
    SHEETS[f"{_boss}Icon"] = {
        **SHEETS[_boss],
        "flat": BOSS,
        "scale": (1, 8),
        "step": 2,
        "only": BOSS_ICON,
    }

# An ordinary monster roaming a map and in the bestiary (src/sheetMonsters.ts),
# from the sheet the battle packs above. On a map at half its battle ratio,
# whatever that is set to (as the hero and the bosses are 5/8 in battle and
# 5/16 on a map), so the maps keep the sizes the battle gives them beside
# each other. Its feet about this many px under the cell's middle, where the
# 32-cell grid it stands in for (64px) had its own: the hit box (sceneCommon
# addRoamer) is set about that middle, and the "!" of one that has seen the
# hero stands 40px over it. The SLIME's as its grid's, on the bottom row;
# the GOBLIN's 4px under its grid's (24), which keeps the sheet's taller back
# as far under the "!" as the grid's head was.
# The CURSED GOBLIN's as the GOBLIN's (30 at the same 5/26): the two share a
# grid and a hit box, and its side and back, 53px tall (the GOBLIN's 54 and
# 56), end 20px under the "!"'s ink. Its rim on the cave's floor reads as
# the BAT's (AGENTS.md's measure): 12% of its outer texels within 40 of the
# zones' 0x312d2a, 3-6% two deep, and 21-24% of the floor's darkest speck
# 0x26231f (the BAT's 22-24). Its dark tunic and club blend with its
# outline there, where the GOBLIN's brown loses 2-5% and 10%.
# The WOLF's as its grid's (24, the bottom of its paws; 25 at its 5/26, whole
# sheet px): the hit box ends on its paws as it did, and its ears stand 28-29px
# over the middle where the grid's front and back had them at 32 and 30.
# The BAT's as its grid's too, which is no ground line: a flier's grid hung
# over its texture's bottom row, its lowest row 6px under the middle (y 2..38
# of 64), and so does the sheet's, its ears 30px over the middle as the
# grid's were (34 seen from the side: 10 and 6px under the "!"). 6 at its
# 1/6, where every whole px is whole sheet px.
# The WASP's as its grid's, a flier's too (its legs' ends 28px under the
# middle, y 12..60 of 64): 30 at its 5/29, whole sheet px, the sting's tip 2px
# under where the grid's legs ended and the wing's tip 20px over the middle,
# where the grid's antennae were (20px under the "!"). Its side, level with
# them (`ground`), ends 22px under the middle.
# The SILVER WASP's as its twin's (28, the grid it was drawn on; 30 at the
# same 5/29), so the two hover and are touched alike: the sting's tip 30px
# under the middle, the antennae 23 over it (17px under the "!"), its side
# ending 25 under it. 53px tall on a map and 53 wide (the WASP 50 and 52).
# The SPIDER's and the ORC's as their grids' (26, the bottom row of either;
# 25 at the SPIDER's 5/24, whole sheet px): the spider 70px wide and 47 tall
# on a map (its grid 52 and 52), the orc 57 and 59 (50 and 50).
# The NIGHT WISP's as its grid's, a flier's (its grid hung from its texture's
# bottom row, y 20..64 of 64): 32 at its 1/6, the flame 54px tall over it
# (its grid 44).
# The FROST MOTH's as its grid's, a flier's (its grid hung over its texture's
# bottom row, y 4..52 of 64: its abdomen's tip 20px under the middle): 20 at
# its 5/29, its wings' tips 29px over the middle (11px under the "!").
# The AURORA MOTH's as the FROST MOTH's, its grid's (20 at its 5/29): its
# front's and side's wings' tips 30px over the middle, its back's 27 (10
# and 13px under the "!"); 52px wide and 50 tall on a map (the FROST
# MOTH's 50 and 50).
# The FIRE IMP's 4px under its grid's (26), as the GOBLIN's: the sheet's side
# and back stand 9 and 10px taller than its front (their horns up), and on
# the grid's line their horns went 6px into the "!" (its foot 40px over the
# middle, its ink 3px over that); here they end under the ink. 62px tall on
# a map at 2/9 and 71 wide with its wings (its grid 56 and 52).
# The GILDED IMP's as its twin's (30), so the two stand and are touched alike
# over their feet. Its side and back are no taller than its front (64 and 62px
# over its feet for 63), so its horns end 9px under the "!"'s ink, 5 at the
# top of its hop (its grid's 26 would leave them 5 and 1). 63px tall on a map
# at 2/9 and 70 wide with its wings.
# The GOLDEN SLIME's as the SLIME's, its grid's (30 at its 5/21).
# The MAGMA SLIME's as the SLIME's too, the grid it was drawn on (30 at 5/21).
# The YETI's and the SALAMANDER's as their grids' (28, the YETI's feet 4px
# over its texture's bottom, 30 at its 5/23, whole sheet px; 20, the
# SALAMANDER's, 12px over): the yeti 61px tall on a map and its side 63, 7px
# under the "!", the salamander 70 long and 48 tall (its grid 50 and 50).
MONSTER_FEET = {
    "slime": 32,
    "goblin": 28,
    "cursedGoblin": 28,
    "bat": 6,
    "wasp": 28,
    "silverWasp": 28,
    "wolf": 24,
    "spider": 26,
    "orc": 26,
    "wisp": 32,
    "frostMoth": 20,
    "auroraMoth": 20,
    "fireImp": 30,
    "gildedImp": 30,
    "goldSlime": 32,
    "magmaSlime": 32,
    "yeti": 28,
    "salamander": 20,
}


def off_battle(monster: str, feet: int) -> dict[str, dict]:
    """The map and bestiary sheets of an ordinary monster, by its battle sheet's ratio."""
    num, den = SHEETS[monster].get("scale", (NUM, DEN))
    g = gcd(num, den * 2)
    num, den = num // g, den * 2 // g
    return {
        f"{monster}Field": {
            **SHEETS[monster],
            "scale": (num, den),
            # a cell's sides even, and whole sheet px at the ratio
            "step": lcm(2, num),
            "only": BOSS_FIELD,
            # the nearest that leaves the feet line on a whole sheet px too
            "feet": round(feet / num) * num,
        },
        # Its bestiary icon, centred on its body: its map picture's half, as
        # the grids' icons are (BestiaryUI ICON_SCALE), to the nearest 1/n,
        # which packs a cell tight about it whatever the battle's ratio (at
        # 5/42 a cell's sides were multiples of 10 and the icon sat 3px over
        # its middle)
        f"{monster}Icon": {
            **SHEETS[monster],
            "flat": BOSS,
            "scale": (1, round(den * 2 / num)),
            "step": 2,
            "only": BOSS_ICON,
        },
    }


for _monster, _feet in MONSTER_FEET.items():
    SHEETS.update(off_battle(_monster, _feet))

# A monster's new sheets, drawn to move: one for its battle (4x3) and one for
# the maps (7x4), each taking the place of what the eight poses above packed
# for it once it is here (BATTLES, MAPS). The names are the game's (foePoses.ts,
# monsterWalk.ts) and the cards' (docs/sprite-prompts/cards/foe.js
# BATTLE_FRAMES, MAP_FRAMES), in reading order; a side faces left.
BATTLE = [
    "idle",
    "idle1",
    "idle2",
    "idle3",
    "charge",
    "lunge",
    "attack",
    "recover",
    "hurt",
    "reel",
    "gather",
    "rage",
]
# The second battle sheet's (4x3 too), the drawings between those: into the
# blow, through it and out, and between the rest (foePoses.ts BETWEEN_POSES).
# The <name>-motion-1.png kept in art-src/sheets/ are of another layout
# (prompt_guides/motion.py).
MOTION = [
    "ready",
    "ready2",
    "draw",
    "coil",
    "push",
    "swing",
    "follow",
    "settle",
    "flung",
    "steady",
    "uncurl",
    "blink",
]
# A row a way, its stand and the six steps of its walk, and the stands that are
# no walk: each way's breath let out, the side's eyes shut, and the hero seen.
# Of those the game shows `alert` alone so far.
MAP = [
    "idle",
    *(f"down{i}" for i in range(1, 7)),
    "back",
    *(f"up{i}" for i in range(1, 7)),
    "side",
    *(f"side{i}" for i in range(1, 7)),
    "idle2",
    "back2",
    "sideOut",
    "sideBlink",
    "notice",
    "alert",
    "alert2",
]
# The first map cards' layout, 4x4 with four steps a way, which the SLIME's
# sheet came in: its line takes this in place of MAP's (new_sheets).
MAP_OF_FOUR = {
    "cols": 4,
    "across": 4,
    "names": [f"{way}{i}" for way in ("down", "up", "side") for i in range(1, 5)]
    + ["idle", "back", "side", "alert"],
}
# A way a row put together from sheets of one way each (wolf-walk-sheet.py): its
# stand, its six steps and what the last cell of such a sheet is for.
MAP_BY_WAY = [
    name
    for way, stand, last in (
        ("down", "idle", "idle2"),
        ("up", "back", "back2"),
        ("side", "side", "alert"),
    )
    for name in (stand, *(f"{way}{i}" for i in range(1, 7)), last)
]


def middles(
    names: list[str], cols: int, wide: int, high: int, ground: int
) -> dict[str, tuple[int, int]]:
    """`at` for a map sheet put together by a script beside this one: every body
    over the middle of its cell, `ground` px under the cell's top."""
    return {
        name: (wide * (i % cols) + wide // 2, high * (i // cols) + ground)
        for i, name in enumerate(names)
    }


# the cells of map-walk-sheets.py
OF_FOUR = {**MAP_OF_FOUR, "at": middles(MAP_OF_FOUR["names"], 4, 400, 380, 360)}
# what is packed of one that never sees the hero (temper.ts): all but `alert`
UNSEEING = MAP_OF_FOUR["names"][:-1]


def by_way(
    cell: tuple[int, int, int],
    front: tuple[int, int],
    back: tuple[int, int],
    side: tuple[int, int],
    alert: tuple[int, int] | None = None,
) -> dict:
    """A line of MAPS for a sheet of MAP_BY_WAY put together by a script beside
    this one: its cells (`middles`), and the ratio of each way and of `alert`,
    which is left out without one. So are the two breaths: the game draws none."""
    spare = {"idle2", "back2"} | (set() if alert else {"alert"})
    return {
        "cols": 8,
        "across": 8,
        "rows": 3,
        "names": MAP_BY_WAY,
        "only": [name for name in MAP_BY_WAY if name not in spare],
        "scale": front,
        "scales": {
            **dict.fromkeys(MAP_BY_WAY[8:16], back),
            **dict.fromkeys(MAP_BY_WAY[16:23], side),
            **({"alert": alert} if alert else {}),
        },
        "at": middles(MAP_BY_WAY, 8, *cell),
    }


# Another monster's is a line: its key, and the `scale` its idle stands as
# tall at as the eight poses' does. Left out, a run names the nearest ratios
# (nearest_ratios) and stops. The file is the eight poses' name and "-battle"
# or "-walk"; what else a sheet needs (`stand`, `flat`, `own`) goes in the line.
#
# The GOBLIN's: 104px tall and 110 wide at rest as its eight poses' (269 sheet
# px at 5/13; 219 here), its texels 1.02 times theirs. On its feet in every
# frame: they keep their places within 2px through the breath (idle to idle3),
# where the belt's buckle sways 3. `stand` for its blow (attack): the club's
# head lies on the ground ahead of it, and with that among its feet the frame
# stood 27px back of them.
# `despill`: of the 29676 opaque texels within two of the empty, 24519 kept
# the sheet's blue by over 0.1; none with it, (1, 1, 58) to (1, 1, 1) on
# average. The 3468 further in are its outline's own navy, as its eight poses'.
BATTLES: dict[str, dict] = {
    "goblin": {"scale": (10, 21), "stand": {"attack": (734, 924)}},
}
# The second battle sheet of a monster of BATTLES, "<name>-motion.png", packed
# into the first's (`more`): one cell and one foot line for the two, so the game
# swaps a frame of the one for one of the other as it does within either. A line
# is as BATTLES' are; its `scale` is its own, the one its `blink`, the plain
# stand with its eyes shut, is as tall at as the first's idle. A frame that came
# wrong is left out by `only`, and the game goes on without it (cellsOf).
MOTIONS: dict[str, dict] = {}
# The poses of a monster's battle sheet that a later one has better, packed in
# their places in it: by its key and the later sheet ("<name>" and this), that
# sheet's `cells` in reading order, "-" one that is not taken. The rest of a
# line is as BATTLES' are; its `scale` is the CELL_STEP/n nearest to what the
# cuts read that sheet at (battle_cuts/<key>.py SHEETS). The cuts are made of
# these poses (battle-cuts.py poses_of): run it after. A monster's icon stays
# its first `idle`.
#
# The CURSED GOBLIN's `charge`: its first had two fists on the club over the
# head and a third by the hip. 102px tall at rest at this ratio as there, and
# 122 with the club up (125). `key_hue`: the sheet's green was left between
# the fist and the brow, 2 texels of it.
REDRAWN: dict[str, dict[str, dict]] = {
    "cursedGoblin": {
        "-motion-1": {
            "cells": "- - - - - - charge - - - - -",
            "scale": (20, 39),
            "key_hue": 0.1,
        }
    },
}
# A row's frames share a ground line, so a hop's height is the sheet's, and
# are centred on their body's box; one whose arms, club or cape swing that box
# is steadier on its head coming and going (WALK): those frames in `head`.
# One whose wings swing it past either stands on a point of the sheet given
# for it (`at`: its column, and the row its feet line lies on), and a frame
# drawn larger or smaller than the rest has a ratio of its own (`scales`).
#
# The SLIME's: 52px tall and 56 wide at rest as its eight poses' (220 sheet px
# at 5/21; 139 here), its feet line where theirs was. It leaves the ground by
# 8-9px in the third frame of a row (22-23 sheet px), its tip 32px over the
# cell's middle there, 11 under the "!"'s ink.
# `despill`: of the 16259 opaque texels within two of the empty, 11101 kept
# the sheet's magenta by over 0.1; none with it, (60, 3, 73) to (3, 3, 16) on
# average. Its greens never have red and blue over green.
#
# The GOBLIN's, put together by goblin-walk-sheet.py: 54px tall at rest and 48
# wide, its eight poses' 52 and 54 (269 sheet px at 5/26; 194 here). It stands
# straight and slim where they crouch, so not by its height alone, as the
# WOLF: at 4/15, their height, its texels are 0.77 times theirs and its head
# from ear to ear 37px to 40; at 5/18 0.83 and 38, its height 2px over, its
# side as tall as a companion's blow beside it (the battle's half, 53). Its
# tallest ends 19px under the "!"'s ink, its feet line where theirs was.
# `at`: the sheet has every body over the middle of its cell already, so each
# stands on that. By its span, club and all, a turn from front to back moved
# its head 3.5px and the side's steps moved theirs 1.1, and by its head
# (`head`) the sway of an ear moved it 0.7 there. So the head keeps its column
# within 0.3px through every row, and the skirt within 1.1 through a turn. It
# sinks 1 and 2px on each foot, as drawn.
# `scales`: the last three are drawn larger, and at 5/19 the head of the one
# that has seen the hero (`alert`) is where the side's was within half a px.
# `despill`: of the 55082 opaque texels within two of the empty, 19664 kept
# the sheet's blue by over 0.1; none with it, (1, 2, 45) to (1, 2, 3) on
# average.
#
# The BAT's: 37px tall from its ears to its feet and 59 wide at rest, its
# eight poses' 36 and 60 (216 sheet px at 1/6; 134 here), its feet line where
# theirs was. Its fourth row came as the side's beat over again, not the
# stands asked for: of it the second alone is packed, the largest, reared up
# with its wing flung over its head, for `alert`.
# `scales`: the side is drawn larger than the front, 167 sheet px from its
# ears to its feet, but shows one wing where the front spreads two. At 3/14
# its ears stand as high over its eyes as the front's do (20px), and it shrank
# at every turn: its steps' texels are 0.68 times the front's there, 0.79 at
# 3/13 and 0.93 at 3/12, where what isn't the wings' pink is as much as the
# front's (868 to 869; 739 at 3/13). Its ears are 3px higher over its eyes
# for it, as in the battle's blow, which a companion turns to from its side.
# In three its head is drawn at 0.92 of the others', so 3/11.
# `at`: centred on its span, which a wing swings, its eyes went 5.3px to and
# fro through the side's beat (at the front's ratio) and 2.7 through the
# front's, and 1.2 up and down. Each stands by its head instead (its eyes,
# the back's by its fur, as the row's first head fits over it): the eyes keep
# within 0.3px in the side and 0.9 in the front, 0.3 up and down, 16 over the
# line from either. The side's beat lies over the cell's middle on average, as
# the front does. `alert`, the tallest, ends 5px under the "!"'s ink.
# `refill`: the key took the violet shade under its chin in part, nine texels
# of down1 85% opaque. None of the gaps it takes back is the background: the
# nearest is 0.37 from it.
# `despill`: of the 38749 opaque texels within two of the empty, 23681 kept
# the sheet's blue by over 0.1; none with it, (2, 2, 51) to (2, 2, 3) on
# average. Its violet lies further in than that rim, under its outline.
#
# The WOLF's, put together by wolf-walk-sheet.py from three sheets, so a ratio
# a way (`scales`): the front is drawn at 0.8 of the other two's size. At rest
# 54px tall and 45 wide from the front, 56 and 49 from behind, 54 and 68 from
# the side; its eight poses' were 53 and 64, 44 and 54, 52 and 77. Its side is
# its battle's idle (107px) at half; the front is as tall for it, though that
# has 0.74 of the old one's texels, whose tail lay out beside it, and the back
# the 2 over that keeps it as broad as the front in the shoulders. Its feet
# line is where theirs was.
# `at`: the sheet has every body over the middle of its cell already, by its
# head from behind and its whole length from the side. A row's head keeps its
# column within 0.3px and sinks 1-3 on each foot, as drawn. `alert` holds its
# head 6px higher and ends 1px under the "!"'s ink.
# `despill`: of the 38937 opaque texels within two of the empty, 27111 kept
# the sheet's blue by over 0.1; none with it, (4, 4, 75) to (4, 4, 5) on
# average. Its blue-violet fur lies further in, under its outline.
#
# The nine of four steps a way, put together by map-walk-sheets.py and the
# FLAME DRAKE's own script (`middles`), are packed about as tall at rest as
# their eight poses (in brackets), px from the front, behind and the side:
#   goldSlime   53 53 53 (55 55 50)    frostMoth    48  48 44 (49 48 45)
#   magmaSlime  55 55 50 (53 58 46)    auroraMoth   47  47 40 (50 47 40)
#   king        90 90 92 (88 87 89)    wisp         53  53 47 (54 51 45)
#   wasp        49 49 50 (50 48 41)    flameDrake   98 105 97 (97 105 103)
#   silverWasp  51 52 47 (53 51 47)
# What flies keeps its eyes at one height through a turn, so from the side the
# moths hang higher over their feet line than they did. The wasps' and the
# moths' two ratios are map-walk-sheets.py's `ratio` and `alert_ratio`, which
# put the eyes of `alert` on the side's: change both or neither. The highest,
# the AURORA MOTH's, ends 4px under the "!"'s ink.
#
# The ten of six steps a way (`by_way`), each put together by a script from a
# sheet a way, so each way has a ratio of its own; px as above:
#   spider        46  46  47 (47  46  46)    troll      110 112 109 (112 112 109)
#   fireImp       65  68  64 (62  72  70)    mossGolem  104 104 102 (102 107 104)
#   gildedImp     62  61  63 (63  62  64)    iceGolem   106 106  99 (104 106 105)
#   salamander    50  53  48 (48  51  46)    orc         61  62  64 (59  63  63)
#   yeti          63  62  62 (61  62  63)    cursedGoblin 52 52  52 (51  53  53)
# The GLACIER GOLEM's side is lower but 1.13 times its texels: as tall as the
# rest it would swell at a turn. `step` is what leaves whole sheet px at all of
# a line's ratios, `feet` the eight poses' line or the px beside it (the ORC's
# 27, 1 lower). The eyes of the FIRE IMP's, the YETI's and the CURSED GOBLIN's
# `alert`, their battle's `charge`, are on the side's at these ratios alone:
# change one and the script's own (ALERT_RATIO, `charge`) with it.
# The SPIDER's front and back feet leave the line by up to 5px, as drawn: they
# go nearer and farther along the ground.
MAPS: dict[str, dict] = {
    "slime": {**MAP_OF_FOUR, "file": "slime-map.png", "scale": (3, 8)},
    "goblin": {
        "scale": (5, 18),
        "scales": dict.fromkeys(["notice", "alert", "alert2"], (5, 19)),
        "at": {
            **{
                name: (256 * (i % 7) + 128, 256 * (i // 7) + 247)
                for i, name in enumerate(MAP)
            },
            "notice": (1172, 1015),
            "alert": (1428, 1015),
            "alert2": (1686, 1015),
        },
    },
    "bat": {
        "names": [*MAP[:21], "beat1", "alert", *(f"beat{i}" for i in range(3, 8))],
        "only": [*MAP[:21], "alert"],
        "scale": (3, 11),
        "scales": {
            **dict.fromkeys(["side", "side2", "side3", "side4", "side6"], (3, 12)),
            **dict.fromkeys(["side1", "side5", "alert"], (3, 11)),
        },
        "at": {
            "idle": (121, 212),
            "down1": (350, 210),
            "down2": (567, 212),
            "down3": (774, 214),
            "down4": (986, 214),
            "down5": (1205, 210),
            "down6": (1425, 210),
            "back": (121, 431),
            "up1": (351, 431),
            "up2": (570, 433),
            "up3": (779, 434),
            "up4": (990, 433),
            "up5": (1207, 433),
            "up6": (1427, 433),
            "side": (125, 685),
            "side1": (335, 675),
            "side2": (566, 684),
            "side3": (781, 683),
            "side4": (1007, 684),
            "side5": (1207, 679),
            "side6": (1436, 680),
            "alert": (336, 917),
        },
        "refill": 0.35,
    },
    "wolf": {
        "cols": 8,
        "across": 8,
        "rows": 3,
        "names": MAP_BY_WAY,
        "scale": (3, 10),
        "scales": {
            **dict.fromkeys(MAP_BY_WAY[8:16], (3, 14)),
            **dict.fromkeys(MAP_BY_WAY[16:], (3, 11)),
        },
        "at": {
            name: (320 * (i % 8) + 160, 300 * (i // 8) + (291 if i < 8 else 290))
            for i, name in enumerate(MAP_BY_WAY)
        },
    },
    "goldSlime": {**OF_FOUR, "scale": (3, 10), "only": UNSEEING},
    "magmaSlime": {**OF_FOUR, "scale": (3, 10), "only": UNSEEING},
    "king": {**OF_FOUR, "scale": (1, 2), "only": UNSEEING},
    "wasp": {**OF_FOUR, "scale": (2, 9), "scales": {"alert": (1, 6)}},
    "silverWasp": {**OF_FOUR, "scale": (3, 14), "scales": {"alert": (3, 17)}},
    "frostMoth": {**OF_FOUR, "scale": (2, 9), "scales": {"alert": (1, 6)}},
    "auroraMoth": {**OF_FOUR, "scale": (2, 9), "scales": {"alert": (1, 6)}},
    "wisp": {**OF_FOUR, "scale": (3, 13), "only": UNSEEING},
    "flameDrake": {
        **MAP_OF_FOUR,
        "scale": (4, 9),
        "only": UNSEEING,
        "at": middles(MAP_OF_FOUR["names"], 4, 380, 380, 370),
    },
    "spider": by_way((440, 300, 285), (5, 24), (5, 24), (5, 24), (5, 24)),
    "fireImp": {
        **by_way((460, 340, 330), (1, 4), (1, 4), (5, 16), (2, 9)),
        "step": 10,
        "feet": 30,
    },
    "gildedImp": {
        **by_way((300, 270, 260), (1, 4), (1, 4), (3, 10)),
        "step": 6,
        "feet": 30,
    },
    "salamander": {
        **by_way((340, 320, 310), (1, 6), (2, 11), (5, 16), (5, 16)),
        "step": 20,
        "feet": 20,
    },
    "orc": {
        **by_way((340, 320, 310), (3, 14), (3, 14), (3, 10), (3, 10)),
        "step": 6,
        "feet": 27,
    },
    "yeti": {
        **by_way((340, 320, 310), (5, 24), (5, 24), (5, 18), (5, 23)),
        "step": 10,
        "feet": 30,
    },
    "troll": {
        **by_way((340, 320, 310), (2, 5), (5, 13), (5, 9)),
        "step": 10,
        "feet": 50,
    },
    "mossGolem": {
        **by_way((340, 320, 310), (5, 13), (2, 5), (5, 9)),
        "step": 10,
        "feet": 50,
    },
    "iceGolem": {
        **by_way((320, 300, 290), (5, 13), (5, 13), (1, 2)),
        "step": 10,
        "feet": 50,
    },
    "cursedGoblin": {
        **by_way((340, 340, 330), (5, 28), (5, 28), (5, 21), (1, 5)),
        "step": 10,
        "feet": 30,
    },
}
# The keepers of the town and the PEDDLER (npcSheets.ts), by the id of their
# "<id>Npc": the ratio of their walks' front, back and left side, each a sheet
# handed over at a size of its own. They stand on a map as tall as they do still,
# within a px (front, back, side, and still):
#   GUARD      60 60 60  60      ELDER      58 58 57  58
#   PEDDLER    57 56 56  56      SHOP       57 56 57  57
#   BLACKSMITH 55 55 56  56      GAMBLER    60 60 61  60
#   ARENA      58 57 57  58      HUNTER     58 58 58  58
WALKS: dict[str, tuple[tuple[int, int], tuple[int, int], tuple[int, int]]] = {
    "guard": ((8, 45), (1, 5), (2, 11)),
    "peddler": ((1, 6), (8, 43), (8, 47)),
    "blacksmith": ((8, 49), (2, 11), (8, 47)),
    "arena": ((8, 47), (4, 21), (8, 47)),
    "elder": ((8, 47), (4, 21), (4, 23)),
    "shop": ((1, 6), (8, 43), (8, 47)),
    "gambler": ((8, 45), (1, 5), (1, 6)),
    "hunter": ((2, 13), (4, 21), (2, 13)),
}
# A keeper's full sheet, by its rows (npcMotion.ts): its breath and its blink,
# its talk, its own act, and its side and back, which nothing shows yet
STAND = [
    *("idle", "fall", "idle2", "rise", "blinkHalf", "blink", "blink2"),
    *("talkUp", "talk", "talkShut", "talkSmall", "talkBlink", "talk2", "talk2Shut"),
    *(f"act{i}" for i in range(7)),
    *("side", "side2", "sideBlink", "sideTalk", "sideShut", "back", "back2"),
]


def new_sheets(monster: str) -> dict[str, dict]:
    """What `monster`'s new sheets pack, by the keys they take over."""
    eight = SHEETS[monster]
    stem = eight["file"].removesuffix(".png")
    out: dict[str, dict] = {}
    if monster in BATTLES:
        battle = {
            "file": f"{stem}-battle.png",
            "cols": 4,
            "across": 4,
            "rows": 3,
            "names": BATTLE,
            "despill": True,
            **BATTLES[monster],
        }
        out[monster] = battle
        if monster in MOTIONS:
            motion = {
                "file": f"{stem}-motion.png",
                "cols": 4,
                "names": MOTION,
                "despill": True,
                **MOTIONS[monster],
            }
            out[monster] = {**battle, "more": [motion]}
        if "scale" in battle:
            # its icon as big as the eight poses' was, to the nearest 1/n
            num, den = battle["scale"]
            was_num, was_den = eight.get("scale", (NUM, DEN))
            icon = SHEETS[f"{monster}Icon"]
            n = icon["scale"][1] * (was_num / was_den) / (num / den)
            out[f"{monster}Icon"] = {
                **battle,
                "flat": BATTLE,
                "scale": (1, round(n)),
                "step": icon["step"],
                "only": BOSS_ICON,
            }
    if monster in MAPS:
        line = MAPS[monster]
        head = line.get("head", [])
        field = {
            "file": f"{stem}-walk.png",
            "cols": 7,
            "across": 7,
            "rows": 4,
            "names": MAP,
            "ground": "row",
            "flat": [name for name in line.get("names", MAP) if name not in head],
            "despill": True,
            **line,
        }
        out[f"{monster}Field"] = on_feet(field, SHEETS[f"{monster}Field"]["feet"])
    return out


def redrawn(battle: dict, stem: str, later: dict[str, dict]) -> dict:
    """`battle` with the poses of a line of REDRAWN in place of its own."""
    more = [
        {
            "file": f"{stem}{tail}.png",
            "cols": 4,
            "names": line["cells"].split(),
            "only": [name for name in line["cells"].split() if name != "-"],
            "despill": True,
            **line,
        }
        for tail, line in later.items()
    ]
    taken = {name for sheet in more for name in sheet["only"]}
    kept = [n for n in battle.get("only", battle["names"]) if n not in taken]
    return {**battle, "only": kept, "more": [*battle.get("more", []), *more]}


def on_feet(spec: dict, feet: int) -> dict:
    """`spec` with its feet line about `feet` px under the cell's middle, that and half a cell whole sheet px at its ratio."""
    num = spec.get("scale", (1, 1))[0]
    return {"step": 2 * num, "feet": round(feet / num) * num, **spec}


def keeper_stand(who: str) -> dict:
    """What a keeper's full sheet (npc-stand-sheets.py) packs, at the ratio of
    its first one. It is drawn over the middle of its cells, so it stands by them
    (`at`): on its feet, its box or its head, a tool raised or tipped in the act
    pulled the body up to 3px aside."""
    first = SHEETS[f"{who}Npc"]
    return {
        "file": f"npc-{who}-motion.png",
        "cols": 7,
        "across": 7,
        "rows": 4,
        "names": STAND,
        "only": STAND[:21],
        "ground": "row",
        "at": middles(STAND, 7, 460, 480, 470),
        "scale": first["scale"],
        "step": first["step"],
        "feet": first["feet"],
        "despill": True,
        "outline": 1,
    }


def keeper_walk(who: str) -> dict:
    """What a keeper's walks (npc-walk-sheets.py) pack: down, up and to the left,
    which the game mirrors for the right, a stand and six steps each, laid out as
    the townsfolk's (WALK). By the middles of their cells as the full sheet, so a
    keeper sets out and stops in its place: the head keeps its column within
    0.3px in a row (on its box the ARENA's cape pulled it 1.8 aside and the
    ELDER's robe 1.0) and sinks 1px on each foot. `step` 8, the least with whole
    sheet px at every ratio here."""
    front, back, side = WALKS[who]
    names = WALK[:14] + WALK[21:]
    return {
        "file": f"npc-{who}-walk.png",
        "cols": 7,
        "rows": 3,
        "names": names,
        "ground": "row",
        "at": middles(names, 7, 340, 404, 390),
        "scale": front,
        "scales": dict.fromkeys(WALK[7:14], back) | dict.fromkeys(WALK[21:], side),
        "step": 8,
        "feet": SHEETS[f"{who}Npc"]["feet"],
        "despill": True,
        "outline": 1,
    }


# What is packed, by key: SHEETS, which keeps every monster's eight poses
# (sprite-prompt-refs.py and nearest_ratios read them) and every keeper's first
# four (npc-stand-sheets.py), and the new sheets, in place of theirs.
PACKED = dict(SHEETS)
for _monster in {**BATTLES, **MAPS}:
    PACKED.update(new_sheets(_monster))
for _monster, _later in REDRAWN.items():
    _stem = SHEETS[_monster]["file"].removesuffix(".png")
    PACKED[_monster] = redrawn(PACKED[_monster], _stem, _later)
for _who in WALKS:
    PACKED[f"{_who}Npc"] = keeper_stand(_who)
    PACKED[f"{_who}Walk"] = keeper_walk(_who)


# A sheet's `key_hue`: the smudges a generator left inside a figure in its
# background's colour, deeper in than the rim the despill reaches, erased
# whole. The guard's sheet has a blurred dark green blob on the helmet in its
# word (308 px with the key over the others by 0.1, (29, 82, 15) on average)
# and others by the spear under the hand and between the legs: 794 px over
# 0.1, 3-15 px in from the empty, 12 texels of dark olive packed. Taking the
# key out of them as the despill does leaves a dark grey bump, and erasing
# those 794 alone leaves their darker middles (11-25 levels over) and their
# own rim, despilled to a dark ring where they were. So a px over the share
# seeds a smudge, the px over half of it joined to one are of it, and what in
# the rim within 3 px of it had the key's hue (before the despill) or under
# half alpha goes too. Only for a sheet none of whose own colours have the
# key's hue (the guard's red, steel blue, gold, skin and silver have none):
# 2655 px go there, none of those colours, and none is left packed.
def smudges(
    alpha: np.ndarray, rim: np.ndarray, spill: np.ndarray, share: float
) -> np.ndarray:
    """The px of the smudges in the background's hue inside the figures."""
    inner = (alpha >= 0.5) & ~rim
    seeds = inner & (spill > share)
    joined = (inner & (spill > share / 2)).astype(np.uint8)
    _, labels = cv2.connectedComponents(joined, connectivity=8)
    body = np.isin(labels, np.unique(labels[seeds])) & (joined > 0)
    near = cv2.dilate(body.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=3)
    edge = (near > 0) & (alpha > 0) & ((alpha < 0.5) | (rim & (spill > 0)))
    return body | edge


# A sheet's `refill`: what the key took inside a figure that was never the
# background. The key goes by the distance from it alone, so a figure's own
# colours near its hue go too: on the GAMBLER's magenta the lower half of
# each open eye's violet iris ((220, 76, 208), 0.35 from it) went under half
# alpha, packed two to four texels an eye 74-95% opaque, and the despill,
# measuring its rim from them, greyed the iris round them ((148, 75, 145) to
# (94, 75, 90)); the brooch's gem, the potion's pink and the hat band's
# light (0.4-0.5 from it) went part way. So a keyed body (alpha under 1,
# joined by 8) that joins none of the empty about the figures and has no px
# within the share of the background is taken back whole, its colour as
# drawn. A true gap between strands shows the background itself: on that
# sheet the six gaps in the hair come within 0.004-0.034 of it and the three
# slivers between a curl and the potion's cork within 0.157-0.194, where the
# irises stay 0.327 and over and the rest of the figure's own 0.295.
def refilled(alpha: np.ndarray, dist: np.ndarray, share: float) -> np.ndarray:
    """The keyed px inside the figures that are their own colour."""
    keyed = (alpha < 1).astype(np.uint8)
    n, labels = cv2.connectedComponents(keyed, connectivity=8)
    nearest = np.full(n, np.inf, np.float32)
    np.minimum.at(nearest, labels.ravel(), dist.ravel())
    taken = nearest > share
    # the px at alpha 1, and what joins the sheet's edge (the empty about
    # every figure and the rims blended into it)
    taken[0] = False
    taken[np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]])] = False
    return taken[labels]


# A sheet's `outline`: how far its outermost texels go to the darkest px drawn
# under them. A keeper's outline is about a texel wide on the map (0.7-1.7px;
# the hero's and the monsters' two to four), so the area filter blends it with
# what is inside it, and more in the views drawn later and thinner: over the
# eight, the outermost texels' luma was 14-34 standing and stepping to the
# front, 40-74 from behind and 16-45 from the side, so the outline faded as one
# of them turned to walk. At 1 it is 1-5, 6-13 and 2-7. Lost into the ground
# they stand on (AGENTS.md, the ring's loss) at night in autumn, the worst of
# the town: 3-23% standing and 14-37% walking, to 0-2 and 0-4; the PEDDLER in
# the cave 56 and 70% by day and 83 and 88 by night, to 9 and 10, 26 and 22.
# - No darker than drawn, but a line drawn lighter than INK (the ARENA's back
#   is outlined in brown, luma 28 at 1) goes down to it, its hue kept.
# - What runs under four texels across (a spear's shaft, a staff, a bow and its
#   string, a flask's neck, a curl's tip) goes THIN as far: its outline is most
#   of it, and at 1 the GAMBLER's flask from the side was a black cross.
# The alpha is left alone, so no figure grows. Not for the townsfolk's walks:
# theirs is 7-12 as it is.
INK = 10 / 255
THIN = 0.5
LUMA = np.array([0.299, 0.587, 0.114], np.float32)


def runs(solid: np.ndarray, least: int) -> np.ndarray:
    """The solid texels whose row has `least` or more of them on end there."""
    padded = np.pad(solid, ((0, 0), (least - 1, least - 1)))
    width = solid.shape[1]
    # full[:, i]: the `least` texels up to column i, all solid
    full = np.logical_and.reduce(
        [padded[:, k : k + width + least - 1] for k in range(least)]
    )
    return solid & np.logical_or.reduce([full[:, k : k + width] for k in range(least)])


def outlined(small: np.ndarray, src: np.ndarray, share: float) -> np.ndarray:
    """`small`, the cell packed from `src`, with its outline as dark as drawn."""
    solid = small[..., 3] >= 0.5
    about = np.pad(solid, 1)
    inner = about[:-2, 1:-1] & about[2:, 1:-1] & about[1:-1, :-2] & about[1:-1, 2:]
    # the darkest px under each texel: written lightest first, the last stays
    ys, xs = np.where(src[..., 3] >= 0.5)
    rgb = src[ys, xs, :3]
    order = np.argsort(-(rgb @ LUMA), kind="stable")
    ty = ((ys + 0.5) * small.shape[0] / src.shape[0]).astype(int)
    tx = ((xs + 0.5) * small.shape[1] / src.shape[1]).astype(int)
    dark = small[..., :3].copy()
    dark[ty[order], tx[order]] = rgb[order]
    dark *= np.minimum(1, INK / np.maximum(dark @ LUMA, 1e-4))[..., None]
    broad = runs(solid, 4) & runs(solid.T, 4).T
    k = np.where(solid & ~inner, np.where(broad, share, share * THIN), 0)
    out = small.copy()
    out[..., :3] += (dark - small[..., :3]) * k[..., None].astype(np.float32)
    return out


def load(
    path: Path, despill: float = 0, key_hue: float = 0, refill: float = 0
) -> np.ndarray:
    """The sheet as float RGBA (0..1), its flat background keyed out where it
    has no alpha of its own, and with `despill` (a sheet's option: all of it
    at 1, or a share) the background's colour taken out of the rim it left;
    with `key_hue` (a share) the smudges of that colour inside it erased;
    with `refill` (an RGB distance) the figures' own colours the key took
    inside them taken back."""
    bgra = cv2.imread(str(path), cv2.IMREAD_UNCHANGED)
    if bgra is None:
        sys.exit(f"cannot read {path}")
    if bgra.shape[2] == 3:
        bgra = np.dstack([bgra, np.full(bgra.shape[:2], 255, np.uint8)])
    rgba = bgra[..., [2, 1, 0, 3]].astype(np.float32) / 255
    if rgba[..., 3].min() < 1:
        return rgba
    rgb = rgba[..., :3]
    bg = np.median(rgb[:16, :16].reshape(-1, 3), axis=0)
    dist = np.sqrt(((rgb - bg) ** 2).sum(axis=2))
    # out under LO, in over HI (0..1 RGB distance): the generators' flat
    # colour wanders by a few levels, a figure's edge blends into it
    lo, hi = 0.24, 0.5
    alpha = np.clip((dist - lo) / (hi - lo), 0, 1)
    # before the blend and the despill's rim are measured from the empty
    if refill:
        alpha[refilled(alpha, dist, float(refill))] = 1
    # the background's share taken back out of a blended edge
    a = np.maximum(alpha, 1e-3)[..., None]
    rgb = np.clip((rgb - (1 - a) * bg) / a, 0, 1)
    # The px of an outline that blended with the background keep some of its
    # colour: the key takes a px for whole at HI, well before it is. On the
    # walk sheet's green 8249 opaque px had green over red and blue by more
    # than 0.1, every one within two px of the empty, and 711 texels of the
    # packed sheet (3%) kept a green rim, which showed on snow. So within
    # two px of the empty the background's high channels (green; red and
    # blue of a magenta) come down by what the lower of them has over the
    # highest of the others, which is no colour an outline has of its own.
    # Asked for a sheet (`despill`): the rim of a figure that is the
    # background's hue itself (a navy outline on blue) would grey with it.
    key = bg > (bg.max() + bg.min()) / 2
    if (despill or key_hue) and key.any() and not key.all():
        empty = (alpha < 0.5).astype(np.uint8)
        rim = cv2.dilate(empty, np.ones((3, 3), np.uint8), iterations=2) > 0
        spill = rgb[..., key].min(axis=2) - rgb[..., ~key].max(axis=2)
        erase = smudges(alpha, rim, spill, float(key_hue)) if key_hue else None
        if despill:
            rgb[..., key] -= (float(despill) * np.maximum(spill, 0) * rim)[..., None]
        if erase is not None:
            alpha[erase] = 0
    return np.dstack([rgb, alpha])


def frames_of(
    rgba: np.ndarray, count: int, cols: int, bare: frozenset[int] = frozenset()
) -> list[np.ndarray]:
    """A mask a frame, in reading order: the `count` largest bodies, each with the specks next to it (a hurt's ticks, a splash), but those at `bare` (their places in that order) with none."""
    solid = (rgba[..., 3] >= 0.5).astype(np.uint8)
    joined = cv2.dilate(solid, np.ones((7, 7), np.uint8))
    n, labels, stats, centroids = cv2.connectedComponentsWithStats(
        joined, connectivity=8
    )
    order = sorted(range(1, n), key=lambda i: -stats[i, cv2.CC_STAT_AREA])
    mains, specks = order[:count], order[count:]
    if len(mains) < count:
        sys.exit(f"found {len(mains)} figures, expected {count}: two of them touch")

    def box(i: int) -> tuple[int, int, int, int]:
        x, y, w, h = (
            int(stats[i, k])
            for k in (
                cv2.CC_STAT_LEFT,
                cv2.CC_STAT_TOP,
                cv2.CC_STAT_WIDTH,
                cv2.CC_STAT_HEIGHT,
            )
        )
        return x, y, x + w, y + h

    def gap(a: tuple[int, int, int, int], b: tuple[int, int, int, int]) -> float:
        dx = max(a[0] - b[2], b[0] - a[2], 0)
        dy = max(a[1] - b[3], b[1] - a[3], 0)
        return float(np.hypot(dx, dy))

    owner = {i: [i] for i in mains}
    for s in specks:
        if stats[s, cv2.CC_STAT_AREA] < 40:
            continue
        near = min(mains, key=lambda m: gap(box(s), box(m)))
        if gap(box(s), box(near)) <= 48:
            owner[near].append(s)
    # rows by height on the sheet, then left to right
    by_y = sorted(mains, key=lambda i: centroids[i][1])
    ordered: list[int] = []
    for r in range(0, count, cols):
        ordered += sorted(by_y[r : r + cols], key=lambda i: centroids[i][0])
    return [
        np.isin(labels, [i] if k in bare else owner[i]) & (rgba[..., 3] > 0)
        for k, i in enumerate(ordered)
    ]


def nearest_ratios(key: str, spec: dict, beside: dict | None = None) -> str:
    """The ratios that leave a new sheet's figure about as tall at rest as the
    one it takes the place of (a keeper's walk, as its "<id>Npc"; a second
    battle sheet, as the first, `beside` it)."""

    def rest(of: dict) -> tuple[int, int]:
        rgba = load(SRC / of["file"], of.get("despill", 0))
        names = of["names"]
        plain = "down0" if names is WALK else "blink" if names is MOTION else "idle"
        at = names.index(plain)
        body = frames_of(rgba, len(names), of["cols"])[at] & (rgba[..., 3] >= 0.5)
        ys = np.where(body)[0]
        return int(np.ptp(ys)) + 1, int(body.sum())

    old = beside or SHEETS.get(key) or SHEETS[key.removesuffix("Walk") + "Npc"]
    was_tall, was_texels = rest(old)
    num, den = old.get("scale", (NUM, DEN))
    was = num / den
    tall, texels = rest(spec)
    # a battle's cell is CELL_STEP's, whole sheet px at a CELL_STEP/n; a map's
    # any small ratio's (on_feet)
    battle = spec["names"] is BATTLE or spec["names"] is MOTION
    tops = [CELL_STEP] if battle else [1, 2, 3, 4, 5]
    near = {
        (top // gcd(top, n), n // gcd(top, n))
        for top in tops
        for at in [round(top * tall / (was_tall * was))]
        for n in range(max(at - 1, 1), at + 2)
    }
    lines = [
        f"  ({a}, {b}): {tall * a / b:.1f}px, texels {texels * (a / b) ** 2 / (was_texels * was**2):.2f} times"
        for a, b in sorted(
            near, key=lambda r: abs(tall * r[0] / r[1] - was_tall * was)
        )[:5]
    ]
    return "\n".join(
        [
            f"{key}: no `scale`; it stood {was_tall * was:.1f}px at rest, and would at",
            *lines,
        ]
    )


def cut_out(spec: dict, over: tuple[int, int], first: int = 0) -> list[dict]:
    """A sheet's frames, each with what it is cut from, where it stands and its
    ratio, its size in the cell over that of one at the ratio `over`. `first`:
    the row its own rows are counted from."""
    rgba = load(
        SRC / spec["file"],
        spec.get("despill", 0),
        spec.get("key_hue", 0),
        spec.get("refill", 0),
    )
    names: list[str] = spec["names"]
    cols: int = spec["cols"]
    bare = frozenset(names.index(n) for n in spec.get("bare", []))
    masks = frames_of(rgba, len(names), cols, bare)
    solid = rgba[..., 3] >= 0.5

    boxes = []
    for m in masks:
        ys, xs = np.where(m & solid)
        boxes.append(
            (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)
        )
    height = float(np.median([b[3] - b[1] for b in boxes]))

    num, den = spec.get("scale", (NUM, DEN))
    out = []
    for i, (name, m, b) in enumerate(zip(names, masks, boxes)):
        row = range(i - i % cols, min(len(names), i - i % cols + cols))
        shared = spec.get("ground") == "row" and name not in spec.get("own", [])
        ground = (
            int(
                np.median(
                    [boxes[k][3] for k in row if names[k] not in spec.get("own", [])]
                )
            )
            if shared
            else b[3]
        )
        body = m & solid
        if name in spec.get("flat", []):
            ax = (b[0] + b[2]) / 2
        elif name in spec.get("head", []):
            ax = float(np.where(body[b[1] : b[1] + int(height * 0.4)])[1].mean())
        else:
            # the feet: what stands in the lowest eighth of a figure's height
            band = body[
                max(b[1], min(ground, b[3]) - int(height * 0.125)) : min(ground, b[3])
            ]
            xs = np.where(band)[1]
            if name in spec.get("stand", {}):
                left, right = spec["stand"][name]
                xs = xs[(xs >= left) & (xs < right)]
            ax = float(xs.min() + xs.max() + 1) / 2 if len(xs) else (b[0] + b[2]) / 2
        if name in spec.get("at", {}):
            ax, ground = spec["at"][name]
        n, d = spec.get("scales", {}).get(name, (num, den))
        out.append(
            {
                "name": name,
                "row": first + i // cols,
                "rgba": rgba,
                "mask": m,
                "box": b,
                "ground": ground,
                "ax": round(ax),
                "ratio": (n, d),
                # its size in the cell over the rest's
                "k": (n * over[1]) / (d * over[0]),
            }
        )
    if "only" in spec:
        out = [p for p in out if p["name"] in spec["only"]]
    return out


def pack(key: str, spec: dict, debug: Path | None) -> dict:
    if "scale" not in spec and spec is not SHEETS.get(key):
        sys.exit(nearest_ratios(key, spec))
    num, den = spec.get("scale", (NUM, DEN))
    placed = cut_out(spec, (num, den))
    for more in spec.get("more", []):
        if "scale" not in more:
            sys.exit(nearest_ratios(f"{key}, {more['file']}", more, spec))
        placed += cut_out(more, (num, den), max(p["row"] for p in placed) + 1)
    # a pose drawn again in its old place, the frames of a second sheet last
    order = {name: i for i, name in enumerate(spec["names"])}
    placed.sort(key=lambda p: order.get(p["name"], len(order)))

    step = spec.get("step", CELL_STEP)
    half = (
        max(max(p["ax"] - p["box"][0], p["box"][2] - p["ax"]) * p["k"] for p in placed)
        + PAD
    )
    up = max((p["ground"] - p["box"][1]) * p["k"] for p in placed) + PAD
    down = max(max(p["box"][3] - p["ground"], 0) * p["k"] for p in placed) + PAD

    def cell(px: float) -> int:
        return int(np.ceil(px * num / den / step) * step)

    cw = cell(2 * half)
    if "feet" in spec:
        # the feet line that far under the middle: the taller half twice
        feet = spec["feet"]
        ch = 2 * max(cell(up) - feet, feet + cell(down))
        ch = int(np.ceil(ch / step) * step)
        foot = ch // 2 - feet
    else:
        # the empty rows under the feet, whole body cells of the battle's
        foot = cell(down)
        ch = cell(up) + foot
    for n, d in {p["ratio"] for p in placed}:
        if any(px * d % n for px in (cw, ch, foot)):
            sys.exit(f"{key}: a {cw}x{ch} cell is not whole sheet px at {n}/{d}")

    per_row = spec.get("across", 8)
    rows = -(-len(placed) // per_row)
    sheet = np.zeros((rows * ch, per_row * cw, 4), np.float32)
    for i, p in enumerate(placed):
        # the cell in sheet px, the feet's middle on its centre column
        n, d = p["ratio"]
        sw, sh = cw * d // n, ch * d // n
        ground_src = sh - foot * d // n
        src = np.zeros((sh, sw, 4), np.float32)
        x0, y0, x1, y1 = p["box"]
        # every texel of the frame that is its own (soft edges included)
        ys, xs = np.where(p["mask"])
        x0, x1, y0, y1 = (
            int(xs.min()),
            int(xs.max()) + 1,
            int(ys.min()),
            int(ys.max()) + 1,
        )
        cut = p["rgba"][y0:y1, x0:x1].copy()
        cut[..., 3] *= p["mask"][y0:y1, x0:x1]
        dx, dy = sw // 2 - (p["ax"] - x0), ground_src - (p["ground"] - y0)
        if dx < 0 or dy < 0 or dx + cut.shape[1] > sw or dy + cut.shape[0] > sh:
            sys.exit(f"{key} {p['name']} does not fit its cell")
        src[dy : dy + cut.shape[0], dx : dx + cut.shape[1]] = cut
        # resized with its colours weighted by their alpha, so an edge takes
        # no colour from the empty texels beside it
        pre = src.copy()
        pre[..., :3] *= pre[..., 3:4]
        small = cv2.resize(pre, (cw, ch), interpolation=cv2.INTER_AREA)
        a = small[..., 3:4]
        small[..., :3] = np.where(a > 1e-4, small[..., :3] / np.maximum(a, 1e-4), 0)
        if spec.get("outline"):
            small = outlined(small, src, spec["outline"])
        r, c = divmod(i, per_row)
        sheet[r * ch : (r + 1) * ch, c * cw : (c + 1) * cw] = small

    out = (np.clip(sheet, 0, 1) * 255 + 0.5).astype(np.uint8)
    # nothing under a sixteenth: the resize's faintest fringe would count as body
    out[out[..., 3] < 16] = 0
    OUT.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(
        str(OUT / f"{key}.png"),
        out[..., [2, 1, 0, 3]],
        [cv2.IMWRITE_PNG_COMPRESSION, 9],
    )
    if debug:
        debug.mkdir(parents=True, exist_ok=True)
        # the frames of each row of the sheet one over another, to see what
        # moves and what should not
        onions = []
        for row in sorted({p["row"] for p in placed}):
            at = [i for i, p in enumerate(placed) if p["row"] == row]
            onion = np.zeros((ch, cw, 4), np.float32)
            for i in at:
                r, c = divmod(i, per_row)
                onion += out[r * ch : (r + 1) * ch, c * cw : (c + 1) * cw].astype(
                    np.float32
                ) / len(at)
            back = np.full((ch, cw, 3), 90, np.float32)
            a = np.clip(onion[..., 3:4] / 255 * min(len(at), 3), 0, 1)
            img = (
                back * (1 - a)
                + onion[..., :3]
                * len(at)
                / np.maximum(onion[..., 3:4] / 255 * len(at), 1)
                * a
            )
            img[ch - foot] = (255, 255, 0)
            img[:, cw // 2] = (0, 255, 255)
            onions.append(img)
        cv2.imwrite(
            str(debug / f"{key}-onion.png"),
            np.hstack(onions)[..., ::-1].clip(0, 255).astype(np.uint8),
        )
        flat = out.astype(np.float32)
        a = flat[..., 3:4] / 255
        over = np.array([97, 168, 122], np.float32) * (1 - a) + flat[..., :3] * a
        cv2.imwrite(str(debug / f"{key}-over.png"), over[..., ::-1].astype(np.uint8))
    print(
        f"{key}: {len(placed)} frames, cell {cw}x{ch}, feet {foot}px over the cell's bottom, {(OUT / (key + '.png')).stat().st_size // 1024} KB"
    )
    return {
        "cell": [cw, ch],
        "foot": foot,
        "cols": per_row,
        "frames": [p["name"] for p in placed],
    }


def write_meta(path: Path, meta: dict) -> None:
    path.write_text(json.dumps(meta, indent=2) + "\n")
    # as the repository's formatter lays JSON out (biome checks src/)
    if shutil.which("bunx"):
        subprocess.run(
            ["bunx", "biome", "format", "--write", str(path)],
            cwd=ROOT,
            check=False,
            capture_output=True,
        )


def only_keys(arg: str) -> list[str]:
    """The keys --only names and the map and bestiary sheets packed from
    them (<key>Field, <key>Icon), in PACKED's order."""
    asked = [k for k in arg.split(",") if k]
    unknown = [k for k in asked if k not in PACKED]
    if not asked or unknown:
        sys.exit(f"--only: no such sheet: {', '.join(unknown) or '(none given)'}")
    wanted = {k + tail for k in asked for tail in ("", "Field", "Icon")}
    return [k for k in PACKED if k in wanted]


def sheet_keys() -> list[str]:
    """PACKED's keys as this file has them now: another run may have added
    and packed one since this one read it, and that entry must stay."""
    try:
        return list(runpy.run_path(__file__, run_name="pack_sheets")["PACKED"])
    # whatever a half-made edit of another's raises
    except Exception as e:  # noqa: BLE001
        print(f"re-reading PACKED failed ({e}), keeping this run's keys")
        return list(PACKED)


def main() -> None:
    debug = (
        Path(sys.argv[sys.argv.index("--debug") + 1]) if "--debug" in sys.argv else None
    )
    path = OUT / "sheets.json"
    if "--only" not in sys.argv:
        write_meta(path, {key: pack(key, spec, debug) for key, spec in PACKED.items()})
        return
    at = sys.argv.index("--only") + 1
    if at >= len(sys.argv):
        sys.exit("--only needs KEY[,KEY...]")
    fresh = {key: pack(key, PACKED[key], debug) for key in only_keys(sys.argv[at])}
    # the json's other keys kept as they are, read, merged and written (and
    # formatted) by one run at a time, so runs packing other sheets at once
    # lose none of each other's keys
    lock = Path(tempfile.gettempdir()) / "magic-world-pack-sheets.lock"
    with lock.open("a") as held:
        fcntl.flock(held, fcntl.LOCK_EX)
        old = json.loads(path.read_text()) if path.exists() else {}
        write_meta(
            path,
            {
                key: fresh.get(key, old.get(key))
                for key in sheet_keys()
                if key in fresh or key in old
            },
        )


if __name__ == "__main__":
    main()
