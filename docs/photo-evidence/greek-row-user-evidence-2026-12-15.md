# Greek-row user evidence classification, 2026-12-15

This report indexes the 113 user-supplied HEIC photos saved locally at `data/reference/greek-row-user-2026-12-15/`.

The photo files themselves remain under `data/` because this repository intentionally ignores raw reference downloads. They are evidence for modeling only, not game textures or redistributable assets. The small per-image classification table is copied to `docs/fit-reports/greek-row-user-classification-2026-12-15.csv` so the identification work is preserved with the repo.

## Coverage summary

| Subject | Primary images |
|---|---:|
| Beta Theta Pi House | 18 |
| Lambda Chi Alpha House | 6 |
| Kappa Alpha Theta House | 9 |
| Delta Delta Delta House | 12 |
| Phi Kappa Psi House / 2400E Vanderbilt Place | 16 |
| Kappa Alpha Order House | 13 |
| Kappa Delta House | 11 |
| Alpha Epsilon Pi House | 3 |
| Community Event Space, 2304B Vanderbilt Place | 9 |
| St. Augustine's Episcopal Chapel | 14 |
| Mixed Greek-row courtyard | 2 |

## Method and caveats

Classification used explicit signs first, then architectural continuity across the walk, then GPS/camera sightlines against local OSM building polygons. Camera direction metadata is sometimes noisy, so explicit signage and visual continuity override it. Mixed frames are labeled mixed rather than forced into a single house.

Important corrections:

- `IMG_5834` explicitly shows `2304B`, the Community Event Space. The surrounding light-brick `IMG_5833`-`IMG_5842` sequence is non-Greek campus context, not Kappa Alpha Theta.
- Kappa Alpha Theta is the continuous tan brick sequence in `IMG_5848`-`IMG_5855`, with explicit `KAPPA ALPHA THETA` text in `IMG_5852`.
- `IMG_5870_2` is user-verified distant Delta Delta Delta context. Delta Delta Delta is explicit in `IMG_5876`-`IMG_5881`.
- Phi Kappa Psi is explicit in `IMG_5892`-`IMG_5895`.
- Kappa Delta is explicit in `IMG_5911`-`IMG_5913`; `IMG_5915` is also primarily Kappa Delta.
- Kappa Alpha Order is explicit in `IMG_5914` and continuous through `IMG_5921`.
- Alpha Epsilon Pi is explicit in `IMG_5924`.
- St. Augustine's Episcopal Chapel is retained as spatial context even though it is not a Greek house.

There is no strong primary coverage in this set for Pi Beta Phi, Sigma Nu, Kappa Kappa Gamma, Alpha Tau Omega, Phi Delta Theta / the former PIKE house, Zeta Beta Tau, the Multicultural Community Space, Zeta Tau Alpha, NPHC, or Kappa Sigma.
