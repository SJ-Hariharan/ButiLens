package in.butilens.app;

import java.util.Arrays;

/** Preview exposure, edge energy and frame-to-frame movement. No photo is
 * written here. These are framing hints and never grade a piece of cloth. */
final class FrameGuide {
    static final int SIZE = 96;
    static final int GOOD = 0, DARK = 5, GLARE = 6, FLAT = 7, MOVING = 8, WAITING = 9;
    private static final int N = SIZE * SIZE;
    private final int[] last = new int[N], bins = new int[256];
    private boolean first = true;

    void reset() {
        first = true;
        Arrays.fill(last,0);
    }

    int inspect(int[] argb) {
        if (argb.length != N) return WAITING;
        Arrays.fill(bins,0);
        int edges = 0, movement = 0;
        for (int i=0; i<N; i++) {
            int v = argb[i];
            int y = (77*((v>>16)&255) + 150*((v>>8)&255) + 29*(v&255))>>8;
            bins[y]++;
            movement += Math.abs(y-last[i]);
            last[i] = y;
            if (i>=SIZE && i%SIZE!=0) edges += Math.abs(y-last[i-1])+Math.abs(y-last[i-SIZE]);
        }
        boolean start = first;
        first = false;
        int lo = 0, hi = 255;
        for (int sum=bins[0]; sum<N*.04;) sum += bins[++lo];
        for (int sum=bins[255]; sum<N*.04;) sum += bins[--hi];
        if (hi<65) return DARK;
        if (lo>217) return GLARE;
        if (hi-lo<32 || edges<N*5.5) return FLAT;
        if (start) return WAITING;
        return movement>N*7 ? MOVING : GOOD;
    }
}
