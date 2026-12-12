package in.butilens.app;

import android.app.Activity;
import android.graphics.Insets;
import android.os.Build;
import android.view.View;
import android.view.WindowInsets;
import android.widget.FrameLayout;

final class Edge {
    private Edge() {}

    static FrameLayout root(Activity activity, int color) {
        FrameLayout root = new FrameLayout(activity);
        root.setBackgroundColor(color);
        if (Build.VERSION.SDK_INT >= 35) {
            root.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets i = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        activity.setContentView(root);
        return root;
    }

    static void darkBars(Activity a) {
        a.getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_VISIBLE);
        a.getWindow().setNavigationBarColor(0xFF12223C);
        a.getWindow().setStatusBarColor(0xFF12223C);
    }
}
