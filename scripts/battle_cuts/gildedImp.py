# ruff: noqa: N999
"""GILDED IMP: the cuts between its poses (battle-cuts.py). The poses are
FIRE IMP's, but it was drawn anew: another build, the near arm that strikes,
and wings that swing up behind it in the leap."""

from __future__ import annotations

from battle_cuts._imp import (
    Doll,
    Lean,
    Part,
    Turn,
    healed,
    inked,
    lidded,
    taken_apart,
    xy,
)
from battle_cuts.drawn import Between, Sheet
from battle_cuts.rig import Pic, area, cut, empty, moved, over, painted, tidied, without

# its lunge is the drawn one: the arm turned at the shoulder hid the face
BETWEEN = Between(
    "gilded-imp-between.png",
    0.76,
    {
        "pushA": (0, 1, 102, 1.02, 7),
        "lunge": (0, 2, 105, 1, 10),
        "attackA": (1, 1, 119, 0.95),
        "attackB": (1, 2, 116, 0.93),
    },
)
SHEETS = [
    Sheet(
        "gilded-imp-battle.png",
        0.53,
        # its idle1 has hardly sunk: it is the half way there. Its recover is
        # the lowest of the way home, so the follow
        "- idle01 - -  - lunge - follow  - reel gather -",
        flat="lunge",
        at={"reel": 444},
        by={"lunge": (-5, 0), "follow": (-14, 0)},
        key_hue=0.1,
    ),
    Sheet(
        "gilded-imp-motion-1.png",
        0.53,
        "- ready ready2 -  - draw push -  - flung steady -",
        flat="push",
        at={"ready": 481, "ready2": 790, "flung": 425},
        by={"flung": (-5, 0)},
        key_hue=0.1,
    ),
]

# pushA has its wings down, and in the drawn push they are up for good
LEFT_OUT = "pushA"

# Polygons read off --grid, the outer edge of the outline, first come first
# served: a part takes the whole line round it from what lies behind it.
# fmt: off
IDLE = {
    "head": "267,280 268,288 262,292 253,304 250,318 252,330 262,326 271,317 286,316 287,323 297,325 308,316 322,307 329,301 328,292 323,285 316,284 318,276 336,276 352,284 366,300 372,318 369,334 359,349 347,358 346,365 365,360 378,360 377,371 369,386 361,399 349,411 332,416 323,417 321,424 315,433 302,444 286,451 265,454 248,453 236,446 226,433 220,419 220,408 214,398 209,386 205,370 209,364 217,366 221,371 221,365 214,360 207,350 205,332 209,315 221,296 238,284 254,279",
    "near": "307,448 314,440 328,437 339,444 352,454 363,462 366,481 371,495 369,506 361,511 348,513 334,509 325,501 324,488 334,480 331,469 321,464 311,459",
    "far": "247,456 257,455 260,468 262,485 262,488 256,495 250,502 247,516 232,517 215,509 214,488 222,476 243,474 246,468",
    "nwing": "385,352 384,334 397,333 402,342 414,342 432,354 452,377 466,401 473,418 471,434 463,434 457,424 441,421 427,433 425,459 413,459 407,448 395,446 384,453 381,471 371,471 366,461 360,456 345,456 326,442 320,434 320,428 332,421 348,416 367,401 377,387",
    "fwing": "191,340 201,340 202,355 212,375 240,375 240,440 250,452 250,460 243,467 237,463 228,454 216,457 215,465 205,465 201,452 191,439 177,436 169,443 158,444 158,432 164,421 170,401 169,377 157,375 157,366 171,358 185,354",
    "tail": "352,512 365,511 382,519 398,517 409,506 404,504 392,504 391,497 408,487 425,479 440,478 441,489 438,504 439,524 429,525 422,517 412,533 395,543 375,541 361,536 352,526",
}
IDLE2 = {
    "head": "208,442 215,459 232,476 248,484 268,483 285,478 298,469 308,456 312,449 328,448 345,437 364,402 366,385 362,300 180,300 195,378 198,400",
    "near": "297,472 304,464 318,462 332,471 346,481 349,501 354,515 349,524 335,528 317,523 310,512 317,502 315,492 307,487",
    "far": "214,515 221,502 237,497 239,484 252,483 254,502 242,507 236,515 238,531 225,532 214,526",
    "nwing": "308,454 330,446 350,436 365,402 372,385 369,359 386,359 396,369 422,384 442,414 454,440 452,456 440,454 430,446 412,452 411,480 398,480 385,469 370,474 367,492 355,492 348,475 335,471 318,463",
    "fwing": "147,387 176,364 191,364 192,378 198,398 208,437 212,452 239,486 230,488 218,478 202,485 192,485 181,461 157,463 147,463",
    "tail": "349,517 365,519 382,526 398,516 403,512 383,511 383,502 405,490 430,487 425,533 415,533 410,523 402,538 382,549 365,547 351,537",
}
CHARGE = {
    "near": "329,410 335,400 342,395 352,390 366,392 374,399 380,407 380,424 374,432 366,438 365,450 361,460 345,461 328,459 314,454 309,448 311,436 318,431 332,431",
    "head": "271,286 270,294 262,304 258,318 257,326 263,326 275,316 288,316 289,325 298,325 312,317 328,307 340,297 341,284 352,282 364,295 370,311 368,328 359,342 346,354 342,363 348,362 364,361 368,367 364,386 360,396 345,398 332,406 325,412 322,422 315,432 307,442 292,451 275,458 258,456 248,449 237,441 229,432 221,422 220,411 222,402 214,389 208,365 215,362 221,371 222,362 215,355 210,338 211,321 217,306 231,292 251,285",
    "far": "181,464 181,449 186,441 190,434 197,431 201,427 211,427 215,434 222,442 227,448 229,456 238,457 248,453 259,456 262,468 261,479 248,486 232,488 215,481 205,476 191,473 184,462",
    "nwing": "352,356 361,344 378,329 392,328 393,334 405,325 427,317 446,316 446,327 436,335 435,355 449,371 466,389 466,399 448,401 431,415 429,439 419,439 408,437 394,449 391,469 381,468 371,459 362,461 348,473 337,478 331,472 326,460 310,440 325,412 345,390 366,365 352,362",
    "fwing": "149,394 158,384 169,373 175,355 174,344 170,339 170,332 185,332 202,344 216,358 224,400 240,440 249,449 247,455 228,456 222,440 205,428 193,432 178,437 177,444 169,444 169,435 173,421 167,409 149,404",
    "tail": "350,484 358,489 378,497 391,502 397,498 385,501 379,492 381,481 391,467 408,462 426,467 436,481 438,495 434,507 427,508 419,498 412,494 409,508 402,521 388,528 371,526 361,518 350,509",
    "fleg": "247,516 247,502 257,491 270,486 277,495 284,506 301,512 301,524 294,536 293,556 249,556 249,541 259,531 250,525",
    "nleg": "314,526 309,508 309,490 318,480 335,481 349,487 354,507 369,521 374,538 382,547 382,560 334,560 334,545 342,535 327,532 319,522",
}
ATTACK = {
    "near": "154,502 156,488 164,476 178,471 192,476 205,479 218,486 235,487 251,482 267,471 281,459 291,452 302,451 312,458 314,472 308,484 294,492 284,499 264,511 244,519 224,527 216,535 204,535 201,525 206,519 195,519 183,524 172,523 160,518 160,506",
    "head": "179,411 177,395 174,375 171,363 177,354 181,344 190,344 192,352 205,369 210,369 207,358 214,339 225,325 245,313 258,309 276,309 276,318 266,327 258,342 267,342 270,351 278,347 290,344 302,339 312,331 322,322 330,320 338,329 337,350 331,368 318,382 308,392 300,398 298,404 320,397 334,394 339,398 333,414 323,428 310,440 298,445 288,447 288,456 272,466 258,478 247,486 225,488 214,478 212,464 201,456 189,447 186,435 191,428 192,412",
    "nwing": "327,370 341,361 361,349 381,342 405,337 448,335 465,341 484,349 484,359 468,361 452,372 437,388 436,408 440,420 439,429 428,428 412,428 399,442 399,460 388,460 378,453 367,459 361,469 348,471 331,464 317,454 314,448 332,420 338,400 322,378",
    "fwing": "294,342 307,324 335,305 361,295 373,292 403,293 402,302 389,312 378,325 375,344 342,362 328,370 310,350",
    "tail": "408,513 411,505 435,505 444,500 442,485 438,479 432,486 427,493 419,487 416,475 421,457 435,447 452,446 469,456 477,475 476,488 467,489 459,479 461,495 454,516 440,527 428,526 418,520 408,519",
    "nleg": "347,488 366,479 384,491 396,500 406,497 416,508 433,531 441,536 439,546 427,551 426,558 411,558 402,546 394,535 378,538 360,534 345,524 342,508 342,498",
    "fleg": "291,532 292,517 305,514 322,519 342,514 346,521 354,538 363,543 363,552 352,560 336,560 331,546 322,543 315,547 297,547",
}
RAGE = {
    "head": "257,276 256,284 247,294 242,310 243,321 252,324 262,314 271,308 280,309 281,319 290,320 297,317 308,304 322,297 328,291 325,282 316,277 318,268 337,269 352,279 364,296 367,315 362,327 349,342 338,352 336,357 363,351 372,352 371,364 361,386 349,399 335,406 325,407 324,415 317,429 305,444 295,452 285,463 268,466 251,461 246,449 237,441 224,431 212,416 210,402 212,396 202,386 195,365 199,358 214,364 217,360 209,355 202,342 199,322 205,301 221,286 241,276",
    "near": "316,432 328,421 342,424 352,434 369,444 379,456 379,469 371,479 355,483 335,476 321,471 317,462 322,452 317,442",
    "far": "208,478 216,464 228,459 243,462 252,467 262,466 273,467 276,482 272,496 258,501 249,502 242,512 229,512 216,503 209,492",
    "nwing": "344,350 351,341 367,327 381,321 390,322 402,321 416,316 439,315 438,324 429,333 431,351 444,371 459,387 466,396 464,407 445,403 431,406 423,418 426,439 415,440 408,434 396,439 389,447 389,460 379,460 372,449 361,439 348,424 335,424 322,418 324,406 345,398 366,364 350,356",
    "fwing": "157,339 156,330 182,330 196,339 212,354 224,400 238,438 242,446 232,449 225,460 216,460 214,442 205,436 191,439 180,440 180,425 174,412 164,404 149,404 149,396 159,385 169,372 173,352 166,341",
    "tail": "366,491 378,502 395,506 402,503 404,496 396,501 389,493 389,481 401,466 415,459 432,467 443,481 445,499 436,501 428,493 421,491 420,508 409,526 395,533 380,529 374,518 366,508",
}
HURT = {
    "near": "292,455 297,447 305,446 304,436 312,426 332,424 346,436 353,451 346,462 346,475 337,488 321,489 311,482 301,474 294,466",
    "head": "272,294 271,303 259,312 251,327 250,346 258,337 266,334 277,334 277,345 288,343 301,336 317,336 318,328 310,319 299,319 300,308 320,308 339,317 353,336 356,353 349,372 333,384 319,389 341,385 356,384 357,392 349,407 339,419 328,427 312,431 302,432 297,441 278,452 256,458 246,462 226,461 215,454 207,444 196,434 192,428 191,412 194,392 188,382 187,368 195,368 203,376 206,369 201,362 201,345 207,328 223,309 245,295",
    "far": "171,462 176,449 186,441 198,439 212,447 216,461 219,469 228,467 240,461 244,475 245,489 235,498 221,502 209,498 199,491 185,489 176,479",
    "nwing": "361,358 360,347 370,345 382,356 402,361 426,379 443,401 454,423 455,436 446,436 440,427 422,426 409,439 406,466 396,466 388,456 375,456 364,466 363,476 352,476 347,466 350,450 334,428 345,417 357,407 364,387",
    "tail": "336,508 342,505 350,517 365,523 381,524 389,517 381,516 369,513 369,504 388,496 405,490 419,491 419,502 414,515 411,534 401,534 398,528 388,539 371,547 353,543 341,533",
    "fleg": "227,522 229,508 244,498 258,503 266,514 279,526 279,540 277,556 248,556 227,554 227,541 242,536 232,530",
}
# fmt: on
# where each part hangs on the body
JOINTS = {
    "idle": {
        "head": (292, 446),
        "near": (320, 450),
        "far": (254, 466),
        "nwing": (328, 432),
        "fwing": (238, 430),
        "tail": (358, 520),
    },
    "idle2": {
        "head": (280, 476),
        "near": (312, 474),
        "far": (246, 492),
        "nwing": (322, 454),
        "fwing": (222, 456),
        "tail": (355, 526),
    },
    "charge": {
        "head": (290, 448),
        "near": (320, 446),
        "far": (254, 468),
        "nwing": (330, 436),
        "fwing": (236, 430),
        "tail": (355, 498),
        "nleg": (336, 494),
        "fleg": (280, 500),
    },
    "attack": {
        "head": (280, 452),
        "near": (302, 465),
        "far": (262, 474),
        "nwing": (325, 440),
        "fwing": (322, 360),
        "tail": (392, 502),
        "nleg": (354, 502),
        "fleg": (328, 520),
    },
    "rage": {
        "head": (300, 446),
        "near": (330, 440),
        "far": (268, 480),
        "nwing": (336, 414),
        "fwing": (238, 420),
        "tail": (372, 502),
    },
    "hurt": {
        "head": (284, 448),
        "near": (302, 458),
        "far": (240, 478),
        "nwing": (340, 424),
        "fwing": (222, 430),
        "tail": (346, 526),
        "fleg": (258, 516),
    },
}
# an arm's root and the hide of a wing, in the shade
SHADE = (138, 60, 12)
HIDE = (110, 18, 24)
# what another part lay on, made whole
HEAL = {
    "idle": {
        "body": "262,458 258,440 318,430 334,442 338,466 334,486 344,508 354,516 352,528 330,512 316,492 310,460 270,462 268,502 260,504",
        "nwing": (
            "318,436 324,420 346,404 366,390 384,360 388,380 372,410 340,436",
            HIDE,
        ),
        "fwing": ("208,390 234,384 252,440 246,456 236,450 224,440", HIDE),
    },
    "idle2": {
        "head": "193,396 206,396 211,420 205,424 199,418 196,408",
        "body": "248,486 246,470 300,460 326,464 334,490 340,512 354,530 336,534 316,526 304,500 262,488 256,506 246,506",
        "fwing": ("196,392 216,400 238,470 240,486 230,488 214,470 204,440", HIDE),
    },
    "charge": {
        "body": "262,464 256,444 306,430 334,436 340,460 350,486 344,512 318,524 290,526 274,512 266,490",
        "nwing": (
            "326,440 330,412 344,386 350,358 374,350 388,388 388,430 380,452 366,464 344,470 332,460",
            HIDE,
        ),
        "far": ("234,452 250,446 266,452 266,476 256,486 240,488", SHADE),
        "near": "350,440 368,436 364,462 326,464 326,450 346,450",
        "head": "340,388 362,362 369,366 366,384 360,396 345,400 332,405",
        "fwing": (
            "208,384 232,400 238,440 248,455 236,458 222,440 210,424 206,400",
            HIDE,
        ),
    },
    "attack": {
        "body": "276,488 280,466 298,446 320,450 334,470 376,484 386,506 366,530 340,534 304,530 296,512 290,498",
        "head": "300,342 312,331 324,321 334,320 340,332 332,344 312,352",
        "nwing": (
            "322,366 344,360 356,380 350,430 332,462 312,450 318,420 312,396 316,380",
            HIDE,
        ),
        "fwing": (
            "300,352 316,336 334,318 346,312 354,330 375,342 360,372 330,440 318,440 312,400 302,372",
            HIDE,
        ),
        "nleg": "398,505 410,508 422,518 433,531 440,543 434,547 422,532 406,518",
        "tail": ("384,492 398,498 422,508 426,524 402,524 384,510", SHADE),
    },
    "rage": {
        "body": "276,468 268,456 318,426 340,428 354,446 362,476 368,490 340,484 318,480 290,478 284,490 276,494",
        "fwing": ("212,380 232,396 242,440 246,448 232,450 216,424 208,402", HIDE),
    },
    "hurt": {
        "body": "246,470 242,454 296,438 318,446 326,470 326,490 312,494 296,480 260,474 252,494 244,492|248,500 262,490 292,500 286,526 262,534 248,526",
        "head": "296,434 312,430 328,424 338,414 346,404 350,392 340,396 326,410 310,420 298,426",
        "far": "224,472 236,465 247,469 247,490 236,496",
        "nwing": (
            "330,434 336,414 354,398 366,382 372,400 360,430 352,456 340,450",
            HIDE,
        ),
    },
}
DROP = {
    "charge": ["328,463 346,462 354,470 336,481 326,474"],
    "attack": ["292,340 304,324 318,312 330,316 326,321 312,331 301,342"],
    "hurt": [
        "120,280 194,280 194,345 172,358 120,345",
        "320,486 348,486 348,494 330,500",
    ],
}
# the shut eyes of `idle`: under the brow all skin, and one line
LIDS = (
    "262,404 270,399 280,392 290,386 297,384 302,388 302,398 298,408 288,415 272,413 264,409",
    "225,392 229,391 234,397 240,404 243,407 242,414 234,414 228,408 225,400",
)
LASHES = ("264,406 274,411 286,411 296,405 301,397", "227,405 233,410 241,411")
SKIN = (250, 212, 58)


# How much ink a cut's lines have lost (inked): with it the dark px of a breath
# are the share of the body they are in `idle` and `idle2`, 27 %.
INKED = {
    "idle01": 0.27,
    "idle1": 0.25,
    "idle12": 0.16,
    "idle23": 0.08,
    "idle3": 0.31,
    "idle30": 0.32,
    "swing2": 0.09,
    "uncurl": 0.24,
    "uncurl2": 0.24,
    "steady2": 0.23,
}


def dolls(poses: dict[str, Pic]) -> dict[str, Doll]:
    tables = {
        "idle": IDLE,
        "idle2": IDLE2,
        "charge": CHARGE,
        "attack": ATTACK,
        "rage": RAGE,
        "hurt": HURT,
    }
    return {
        k: taken_apart(poses[k], t, JOINTS[k], heal=HEAL.get(k), drop=DROP.get(k, ()))
        for k, t in tables.items()
    }


# of the received frames, on the canvas: the near arm of ready with the last of
# its line, and the wing behind it in ready2; the piece of the far wing between the horns of lunge
# and the edge of the horn it leaves; the neck of swing, its line and its shade
# fmt: off
READY_ARM = "299,440 300,431 308,427 320,427 340,427 355,431 364,441 368,455 377,461 387,469 392,480 391,490 384,493 378,497 369,498 364,492 355,492 350,485 343,488 334,487 328,479 327,470 332,462 338,456 337,451 325,451 313,453 303,449"
READY_LINE = "300,431 308,422 340,422 357,427 369,437 374,452 382,457 393,467 397,480 394,492 388,490 386,470 368,456 363,442 354,433 340,429 308,429"
READY2_WING = "318,436 345,410 375,410 375,475 350,475 338,458 326,452"
READY2_TOES = "337,555 337,548 342,541 350,537 368,537 376,542 380,549 380,555 376,558 341,558"
LUNGE_WING = "269,336 269,318 290,294 318,284 336,284 336,299 331,300 326,296 318,298 313,305 309,314 296,323 274,335"
LUNGE_HORN = "272,337 274,335 296,323 309,314 313,305 318,298 326,296 331,300 331,306 327,309 324,303 320,308 316,319 300,329 281,339 274,344"
SWING_NECK = "250,440 284,428 316,422 318,440 290,450 276,466 262,464 250,462"
SWING_THROAT = "250,440 284,434 296,440 284,448 272,457 260,457 250,455"
# fmt: on
INK = (6, 2, 8)


def redrawn(new: dict[str, Pic], poses: dict[str, Pic]) -> dict[str, Pic]:
    """The blots of the received frames mended, and the cuts between them made from them."""
    ready, ready2, lunge, gather = (
        new[k] for k in ("ready", "ready2", "lunge", "gather")
    )
    # the ground showed blue through the line round the toes
    toes = area(xy(READY2_TOES)) & (ready2[..., 0] < 1.6 * ready2[..., 2])
    foot = ready2.copy()
    foot[toes] = 0
    ready2 = over(painted(empty(), xy(READY2_TOES), INK), foot)
    # half way down to ready2, its near arm half way too
    arm = moved(cut(ready, xy(READY_ARM)), 24, (311, 440))
    wing = moved(cut(ready2, xy(READY2_WING)), by=(4, -20))
    side = painted(empty(), xy("296,432 308,428 308,454 298,452"), SHADE)
    side = painted(
        side, xy("302,434 305,424 328,424 337,436 352,447 340,450 306,442"), INK
    )
    ready3 = over(wing, side, without(ready, xy(READY_ARM), xy(READY_LINE)), arm)
    return {
        "ready2": ready2,
        "ready3": tidied(Lean(0, 0.955)(ready3)),
        "lunge": tidied(painted(without(lunge, xy(LUNGE_WING)), xy(LUNGE_HORN), INK)),
        "gather2": inked(Lean(1, 1.025)(gather), 0.2),
    }


def cuts(poses: dict[str, Pic]) -> dict[str, Pic]:
    d = dolls(poses)
    idle, idle2, charge, attack, rage, hurt = (
        d[k] for k in ("idle", "idle2", "charge", "attack", "rage", "hurt")
    )
    out = {}
    calm = "fwing tail nwing far body near head"
    out["idle1"] = idle.cut(
        Lean(-3, 0.955),
        calm,
        head=Part(idle, -1, (-4, 7)),
        near=Part(idle, 3, (-1, 2)),
        far=Part(idle, -4, (0, 2)),
        nwing=Part(idle, 1, (-2, 3)),
        fwing=Part(idle, 0, (0, 4)),
        tail=Part(idle, curl=-10),
    )
    out["idle3"] = idle.cut(
        Lean(-4, 0.95),
        calm,
        head=Part(idle2, 2, (-3, 5)),
        near=Part(idle, -3, (0, 6)),
        far=Part(idle, 4, (1, 6)),
        nwing=Part(idle, 5, (-4, 10)),
        fwing=Part(idle, -4, (-2, 10)),
        tail=Part(idle, curl=22),
    )
    out["blink"] = lidded(poses["idle"], LIDS, LASHES, SKIN)
    out["ready"] = rage.cut(
        Lean(-10, 0.96),
        calm,
        head=Part(idle, -4, (-8, 6)),
        near=Part(rage, 6),
        far=Part(rage, 4),
        nwing=Part(idle, -6),
        fwing=Part(idle, 4),
        tail=Part(idle, 0, (-8, 4), curl=-14),
    )
    out["ready2"] = rage.cut(
        Lean(-16, 0.88),
        calm,
        head=Part(idle, -7, (-10, 9)),
        near=Part(rage, -8),
        far=Part(rage, 14, (-4, 0)),
        nwing=Part(idle, -16),
        fwing=Part(idle, 12),
        tail=Part(idle, 0, (-8, 4), curl=16),
    )
    raised = "fwing tail nwing far fleg body nleg head near"
    out["draw"] = idle.cut(
        Lean(-6, 1.02),
        "fwing tail nwing far body head near",
        head=Part(idle, 2, (-6, -4)),
        near=Part(charge, 45),
        far=Part(charge, -40),
        nwing=Part(idle, curl=-14, reach=150),
        fwing=Part(idle, 4, (6, 0)),
        tail=Part(idle, curl=-12),
    )
    out["coil"] = charge.cut(
        Lean(10, 0.95),
        raised,
        head=Part(charge, 5, (4, 4)),
        near=Part(charge, 24, (4, -2)),
        far=Part(charge, 20, (-6, -4)),
        nwing=Part(charge, -12),
        fwing=Part(charge, 14, (5, 0)),
        tail=Part(charge, curl=-40),
        fleg=Part(charge, 8, (0, -4)),
    )
    leap = "fwing tail nwing far fleg body nleg head near"
    out["push"] = attack.cut(
        Turn(22, (370, 480), (-30, -20)),
        leap,
        head=Part(charge, -6, at=(276, 436)),
        near=Part(charge, -14, at=(310, 436)),
        far=Part(charge, 0, at=(246, 440)),
        nwing=Part(charge, -2, at=(322, 428)),
        fwing=Part(charge, 8, at=(236, 424)),
        tail=Part(attack, 0),
    )
    out["lunge"] = attack.cut(
        Turn(10, (370, 480), (-14, -8)),
        leap,
        head=Part(charge, -8, at=(278, 448)),
        near=Part(attack, 94, (12, -2)),
        far=Part(charge, -8, at=(256, 456)),
        nwing=Part(attack, 20),
        fwing=Part(attack, 12),
        tail=Part(attack, -8),
        nleg=Part(attack, -14),
    )
    out["swing"] = attack.cut(
        Turn(3, (370, 480), (-6, -4)),
        "fwing tail nwing body fleg nleg head near",
        head=Part(attack, 3, (-2, -4)),
        near=Part(attack, -14),
        nwing=Part(attack, 6),
        fwing=Part(attack, 4),
        tail=Part(attack, -4),
        nleg=Part(attack, -6),
    )
    # the neck, which the far arm of `charge` hid: the near arm of `attack` has the far hand on it
    neck = painted(empty(), xy(SWING_NECK), INK)
    neck = painted(neck, xy(SWING_THROAT), SHADE)
    out["swing"] = over(neck, out["swing"])
    low = "fwing tail nwing far body head near"
    out["follow"] = rage.cut(
        Lean(-34, 0.84),
        low,
        head=Part(attack, -4, (0, 10)),
        near=Part(attack, -14),
        far=Part(rage, -10),
        nwing=Part(attack, 4),
        fwing=Part(attack, -4, at=(296, 380)),
        tail=Part(rage, curl=-14),
    )
    out["recover"] = rage.cut(
        Lean(-18, 0.9),
        low,
        head=Part(idle, -4, (-8, 14)),
        near=Part(idle, 24),
        far=Part(rage, -20),
        nwing=Part(attack, 10),
        fwing=Part(rage, -4, (12, 6)),
        tail=Part(rage, curl=12),
    )
    out["settle"] = idle.cut(
        Lean(-10, 0.92),
        calm,
        head=Part(idle2, -2, (-6, 8)),
        near=Part(idle, 22, (0, 2)),
        far=Part(idle, 14, (4, 2)),
        nwing=Part(idle, 6, (0, 6)),
        fwing=Part(idle, -4, (0, 8)),
        tail=Part(idle, curl=16),
    )
    out["gather"] = idle2.cut(
        Lean(-10, 0.92),
        calm,
        head=Part(idle2, -8, (-4, 8)),
        near=Part(idle2, 8),
        far=Part(idle2, -10),
        nwing=Part(idle2, 10, (-4, 4), (0.88, 0.95)),
        fwing=Part(idle2, -8, (6, 6), (0.88, 0.95)),
        tail=Part(idle2, curl=30),
    )
    # up from the received gather, which crouches less than idle2 does
    out["uncurl"] = idle.cut(
        Lean(-7, 0.93),
        calm,
        head=Part(idle2, -2, (-6, 6)),
        near=Part(idle, 6, (0, 2)),
        far=Part(idle, -4, (0, 2)),
        nwing=Part(idle, 5, (-2, 5), (0.96, 1)),
        fwing=Part(idle, -3, (0, 6), (0.96, 1)),
        tail=Part(idle, curl=-14),
    )
    struck = "tail nwing far body fleg near head"
    out["flung"] = hurt.cut(
        Lean(26, 0.96),
        struck,
        head=Part(hurt, 10, (4, 2)),
        near=Part(hurt, 16, (2, 0)),
        far=Part(hurt, 24),
        nwing=Part(hurt, -14, (-6, 0)),
        tail=Part(hurt, curl=24),
        fleg=Part(hurt, 24, (0, -2)),
    )
    out["reel"] = hurt.cut(
        Lean(-8, 0.93),
        struck,
        head=Part(hurt, -7, (-6, 5)),
        near=Part(hurt, 24),
        far=Part(hurt, -26, (0, 2)),
        nwing=Part(hurt, 7, (0, 2)),
        tail=Part(hurt, curl=-16),
    )
    out["steady"] = idle.cut(
        Lean(5, 0.97),
        calm,
        head=Part(idle2, 5, (2, 0)),
        near=Part(idle, -10),
        far=Part(idle, 14, (4, 0)),
        nwing=Part(idle, -5, (0, 2)),
        fwing=Part(idle, 4, (2, 3)),
        tail=Part(idle, curl=-12),
    )
    # half way between two of those: the head after the chest, the tail last
    out["idle01"] = idle.cut(
        Lean(-1.5, 0.965),
        calm,
        head=Part(idle, 0, (-1, 0)),
        near=Part(idle, 1, (0, 1)),
        far=Part(idle, -2, (0, 1)),
        nwing=Part(idle, 0, (-1, 0)),
        fwing=Part(idle, 0, (0, 0)),
        tail=Part(idle, curl=-3),
    )
    out["idle12"] = idle2.cut(
        Lean(-2, 1.06),
        calm,
        head=Part(idle2, 0, (-1, -3)),
        near=Part(idle2, 2),
        far=Part(idle2, -2),
        nwing=Part(idle2, 0, (-1, 0)),
        fwing=Part(idle2, 0, (1, 1)),
        tail=Part(idle2, curl=-9),
    )
    out["idle23"] = idle2.cut(
        Lean(-3, 1.07),
        calm,
        head=Part(idle2, 1, (-2, 1)),
        near=Part(idle2, -2),
        far=Part(idle2, 2),
        nwing=Part(idle2, 2, (-1, 3)),
        fwing=Part(idle2, -2, (1, 4)),
        tail=Part(idle2, curl=9),
    )
    out["idle30"] = idle.cut(
        Lean(-2, 0.98),
        calm,
        head=Part(idle2, 1, (-1, 0)),
        near=Part(idle, -2, (0, 2)),
        far=Part(idle, 2, (0, 2)),
        nwing=Part(idle, 3, (-2, 6)),
        fwing=Part(idle, -2, (-1, 6)),
        tail=Part(idle, curl=12),
    )
    out["ready3"] = rage.cut(
        Lean(-13, 0.92),
        calm,
        head=Part(idle, -5.5, (-9, 7.5)),
        near=Part(rage, -1),
        far=Part(rage, 9, (-2, 0)),
        nwing=Part(idle, -11),
        fwing=Part(idle, 8),
        tail=Part(idle, 0, (-8, 4), curl=1),
    )
    # the edge of the far wing the raised fist lay on, and the near one's hide
    # as far as the cheek, both bared by the arms on their way up
    winged = charge.but(
        fwing=healed(
            charge.parts["fwing"], xy("176,430 200,420 214,418 216,428 202,437 182,445")
        ),
        nwing=healed(
            charge.parts["nwing"], xy("308,388 336,376 350,400 344,440 308,444"), HIDE
        ),
    )
    out["draw2"] = charge.cut(
        Lean(-2, 1),
        raised,
        head=Part(charge, 0.5, (-2, -1)),
        near=Part(charge, 9, (-3, 0)),
        far=Part(charge, -9),
        nwing=Part(winged, 6),
        fwing=Part(winged, 2, (2, 0)),
        tail=Part(charge, curl=10),
        fleg=Part(charge, -3, (1, 1)),
    )
    out["coil2"] = charge.cut(
        Lean(5, 0.975),
        raised,
        head=Part(charge, 2.5, (2, 2)),
        near=Part(charge, 10, (2, -1)),
        far=Part(charge, 10, (-3, -2)),
        nwing=Part(charge, -6),
        fwing=Part(charge, 7, (2, 0)),
        tail=Part(charge, curl=-20),
        fleg=Part(charge, 4, (0, -2)),
    )
    out["swing2"] = attack.but(
        # the chest under the arm, whole
        body=healed(
            attack.parts["body"], xy("274,484 292,480 306,506 300,514 284,508 274,500")
        )
    ).cut(
        Turn(1, (370, 480), (-2, -1)),
        "fwing tail nwing body fleg nleg head near",
        head=Part(attack, 1, (1, 0)),
        near=Part(attack, 8),
        nwing=Part(attack, 1, (-2, 0)),
        fwing=Part(attack, 1),
        tail=Part(attack, -1),
        nleg=Part(attack, -2),
    )
    out["gather2"] = idle2.cut(
        Lean(-10, 0.96),
        calm,
        head=Part(idle2, -5, (-4, 5)),
        near=Part(idle2, 5),
        far=Part(idle2, -6),
        nwing=Part(idle2, 6, (-4, 3), (0.92, 0.97)),
        fwing=Part(idle2, -5, (5, 5), (0.92, 0.97)),
        tail=Part(idle2, curl=22),
    )
    out["uncurl2"] = idle.cut(
        Lean(-4, 0.97),
        calm,
        head=Part(idle, -1.5, (-2, 3)),
        near=Part(idle, 5, (0, 2)),
        far=Part(idle, -5, (0, 2)),
        nwing=Part(idle, 4, (-1, 3), (0.98, 1)),
        fwing=Part(idle, -2, (1, 4), (0.98, 1)),
        tail=Part(idle, curl=-7),
    )
    out["steady2"] = idle.cut(
        Lean(2, 0.985),
        calm,
        head=Part(idle2, 3, (1, -1)),
        near=Part(idle, -6),
        far=Part(idle, 6, (4, 1)),
        nwing=Part(idle, -3, (0, 1)),
        fwing=Part(idle, 2, (1, 2)),
        tail=Part(idle, curl=-7),
    )
    out = {k: tidied(v, 200) for k, v in out.items()}
    return {k: inked(v, INKED[k]) if k in INKED else v for k, v in out.items()}
