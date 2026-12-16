package in.butilens.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.SurfaceTexture;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.hardware.camera2.CameraAccessException;
import android.hardware.camera2.CameraCaptureSession;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraDevice;
import android.hardware.camera2.CameraManager;
import android.hardware.camera2.CaptureRequest;
import android.hardware.camera2.params.StreamConfigurationMap;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.util.Size;
import android.view.Gravity;
import android.view.HapticFeedbackConstants;
import android.view.Surface;
import android.view.TextureView;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.io.ByteArrayOutputStream;
import java.util.Collections;
import java.util.concurrent.atomic.AtomicReference;

/**
 * Live, rear-facing viewfinder. Capture the square the operator can see.
 * The hand-off between activities is in-process, transient and never saved
 * into the user's camera roll. No continuous model inference on idle frames.
 */
public final class CaptureActivity extends Activity implements
        TextureView.SurfaceTextureListener, SensorEventListener {
    private static final AtomicReference<byte[]> FRAME=new AtomicReference<>();
    static byte[] takeFrame() { return FRAME.getAndSet(null); }

    private static final int NAVY=0xFF12223C, PAPER=0xFFFBF8F1, YELLOW=0xFFFBD076, MINT=0xFF81E0BB;
    private final Handler main=new Handler(Looper.getMainLooper());
    private CameraDevice camera;
    private CameraCaptureSession session;
    private Surface surface;
    private TextureView preview;
    private Finder finder;
    private TextView shutter, status, autoButton;
    private SensorManager sensors;
    private Sensor gravity,gyro;
    private boolean active,opening,ready,taking,hindi,auto,hasGravity,hasGyro;
    private float ax,ay,az,rotation=0;
    private int lastHint=-1;
    private long steadySince,lastHintTime;
    private int generation, frameCount;
    private final FrameGuide frameGuide=new FrameGuide();
    private final int[] thumb=new int[FrameGuide.SIZE*FrameGuide.SIZE];
    private int quality=FrameGuide.WAITING;
    private long previewAt;
    private Bitmap sample;

    private int dp(int px) { return Math.round(getResources().getDisplayMetrics().density*px); }
    private String t(String en,String hi) { return hindi ? hi : en; }
    private TextView label(String text,int sp,int color) {
        TextView tv=new TextView(this);
        tv.setText(text);tv.setTextSize(sp);tv.setTextColor(color);
        tv.setGravity(Gravity.CENTER);tv.setTypeface(Typeface.create("sans-serif-medium",Typeface.NORMAL));
        tv.setIncludeFontPadding(false);
        return tv;
    }
    private GradientDrawable badge(int fill,int radius,int stroke) {
        GradientDrawable bg=new GradientDrawable();
        bg.setCornerRadius(dp(radius));bg.setColor(fill);
        if(stroke!=0)bg.setStroke(dp(1),stroke);
        return bg;
    }
    private LinearLayout row() {
        LinearLayout l=new LinearLayout(this);l.setGravity(Gravity.CENTER);return l;
    }
    private static LinearLayout.LayoutParams box(int w,int h) { return new LinearLayout.LayoutParams(w,h); }
    private FrameLayout.LayoutParams square(int size) {
        return new FrameLayout.LayoutParams(size,size,Gravity.CENTER);
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        FRAME.set(null);
        hindi=getIntent().getBooleanExtra("hi",false);
        Edge.darkBars(this);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        FrameLayout root=Edge.root(this,NAVY);
        sensors=(SensorManager)getSystemService(SENSOR_SERVICE);
        gravity=sensors.getDefaultSensor(Sensor.TYPE_GRAVITY);
        if (gravity==null) gravity=sensors.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
        gyro=sensors.getDefaultSensor(Sensor.TYPE_GYROSCOPE);
        LinearLayout panel=new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setGravity(Gravity.CENTER_HORIZONTAL);
        panel.setPadding(dp(14),dp(6),dp(14),dp(14));
        root.addView(panel,new FrameLayout.LayoutParams(-1,-1));
        LinearLayout bar=row();
        TextView cancel=label("×",33,PAPER);
        cancel.setContentDescription(t("Cancel","बंद करें"));
        cancel.setOnClickListener(v->finish());
        bar.addView(cancel,box(dp(50),-1));
        bar.addView(label(t("Frame the cloth","कपड़े को फ़्रेम में लें"),18,PAPER),new LinearLayout.LayoutParams(0,-1,1));
        bar.addView(new View(this),box(dp(50),-1));
        panel.addView(bar,box(-1,dp(54)));

        status=label(t("Starting camera…","कैमरा खुल रहा है…"),15,YELLOW);
        panel.addView(status,box(-1,dp(45)));
        FrameLayout slot=new FrameLayout(this);
        panel.addView(slot,new LinearLayout.LayoutParams(-1,0,1));
        preview=new TextureView(this);
        preview.setSurfaceTextureListener(this);
        finder=new Finder();
        FrameLayout squareFrame=new FrameLayout(this){
            @Override protected void onMeasure(int width,int height) {
                int size=Math.min(MeasureSpec.getSize(width),MeasureSpec.getSize(height));
                int spec=MeasureSpec.makeMeasureSpec(size,MeasureSpec.EXACTLY);
                super.onMeasure(spec,spec);
            }
        };
        slot.addView(squareFrame,new FrameLayout.LayoutParams(-1,-1,Gravity.CENTER));
        squareFrame.addView(preview,new FrameLayout.LayoutParams(-1,-1));
        squareFrame.addView(finder,new FrameLayout.LayoutParams(-1,-1));
        TextView note=label(t("Fill the square with 4–8 repeats across.\nKeep borders outside the frame.",
                "एक कतार में 4–8 बूटे दिखाएँ।\nकिनारी फ़्रेम से बाहर रखें।"),15,0xFFD6E0ED);
        note.setLineSpacing(dp(3),1);
        panel.addView(note,box(-1,dp(78)));
        LinearLayout controls=row();
        autoButton=label(t("Auto off","ऑटो बंद"),15,PAPER);
        autoButton.setBackground(badge(0xFF213650,22,0xFF4A5D7A));
        autoButton.setOnClickListener(v->{
            auto=!auto;steadySince=0;lastHint=-1;
            autoButton.setText(auto?t("Auto on","ऑटो चालू"):t("Auto off","ऑटो बंद"));
            autoButton.setTextColor(auto?NAVY:PAPER);
            autoButton.setBackground(badge(auto?YELLOW:0xFF213650,22,auto?YELLOW:0xFF4A5D7A));
        });
        controls.addView(autoButton,box(dp(92),dp(45)));
        if(gravity==null)autoButton.setVisibility(View.INVISIBLE);
        FrameLayout buttonHolder=new FrameLayout(this);
        shutter=label("",1,PAPER);
        shutter.setContentDescription(t("Capture print","फ़ोटो लें"));
        shutter.setBackground(badge(PAPER,42,0));
        shutter.setAlpha(.45f);shutter.setEnabled(false);
        shutter.setOnClickListener(v->capture());
        buttonHolder.setBackground(badge(0x00000000,48,PAPER));
        buttonHolder.addView(shutter,square(dp(63)));
        LinearLayout.LayoutParams shot=box(dp(76),dp(76));
        shot.leftMargin=dp(17);shot.rightMargin=dp(17);
        controls.addView(buttonHolder,shot);
        controls.addView(new View(this),box(dp(92),dp(45)));
        panel.addView(controls,box(-1,dp(86)));
    }

    @Override protected void onResume(){
        super.onResume();active=true;
        if(gravity!=null)sensors.registerListener(this,gravity,SensorManager.SENSOR_DELAY_UI);
        if(gyro!=null)sensors.registerListener(this,gyro,SensorManager.SENSOR_DELAY_UI);
        if(preview.isAvailable())open();
    }
    @Override protected void onPause(){
        active=false;closeCamera();sensors.unregisterListener(this);main.removeCallbacksAndMessages(null);super.onPause();
    }
    private void closeCamera(){
        generation++;opening=false;ready=false;frameCount=0;lastHint=-1;steadySince=0;
        previewAt=0;quality=FrameGuide.WAITING;frameGuide.reset();
        java.util.Arrays.fill(thumb,0);
        if(sample!=null){sample.recycle();sample=null;}
        shutter.setEnabled(false);
        if(session!=null){session.close();session=null;}
        if(camera!=null){camera.close();camera=null;}
        if(surface!=null){surface.release();surface=null;}
    }
    private void error(){
        if(!active||isFinishing())return;
        setResult(RESULT_FIRST_USER);finish();
    }

    @SuppressLint("MissingPermission")
    private void open(){
        if(!active||opening||camera!=null||taking)return;
        if(checkSelfPermission(Manifest.permission.CAMERA)!=PackageManager.PERMISSION_GRANTED){error();return;}
        opening=true;
        final int ticket=++generation;
        main.postDelayed(()->{if(ticket==generation&&!ready)error();},9000);
        CameraManager manager=(CameraManager)getSystemService(CAMERA_SERVICE);
        try{
            for(String id:manager.getCameraIdList()){
                CameraCharacteristics info=manager.getCameraCharacteristics(id);
                Integer facing=info.get(CameraCharacteristics.LENS_FACING);
                if(facing==null || facing!=CameraCharacteristics.LENS_FACING_BACK)continue;
                StreamConfigurationMap map=info.get(CameraCharacteristics.SCALER_STREAM_CONFIGURATION_MAP);
                if(map==null)continue;
                Size[] sizes=map.getOutputSizes(SurfaceTexture.class);
                if(sizes==null || sizes.length==0)continue;
                Size chosen=sizes[0];double best=Double.MAX_VALUE;
                for(Size size:sizes){
                    int shortSide=Math.min(size.getWidth(),size.getHeight());
                    int longSide=Math.max(size.getWidth(),size.getHeight());
                    double score=Math.abs(shortSide-1080)+.12*longSide+(longSide>1920?2000:0);
                    if(score<best){chosen=size;best=score;}
                }
                final Size stream=chosen;
                manager.openCamera(id,new CameraDevice.StateCallback(){
                    @Override public void onOpened(CameraDevice device){
                        if(!active||ticket!=generation){device.close();return;}
                        opening=false;camera=device;
                        configure(device,info,stream,ticket);
                    }
                    @Override public void onDisconnected(CameraDevice device){
                        device.close();if(ticket==generation)error();
                    }
                    @Override public void onError(CameraDevice device,int code){
                        device.close();if(ticket==generation)error();
                    }
                },main);
                return;
            }
            error();
        }catch(CameraAccessException|RuntimeException e){error();}
    }

    private void configure(CameraDevice device,CameraCharacteristics info,Size size,int ticket){
        try{
            SurfaceTexture tex=preview.getSurfaceTexture();
            if(tex==null){error();return;}
            tex.setDefaultBufferSize(size.getWidth(),size.getHeight());
            Integer orientation=info.get(CameraCharacteristics.SENSOR_ORIENTATION);
            boolean portrait=orientation!=null && orientation%180==90;
            float ratio=(float)size.getWidth()/size.getHeight();
            if(portrait)ratio=1f/ratio;
            Matrix m=new Matrix();
            // TextureView applies the sensor rotation. Restore the aspect ratio,
            // center-crop the preview and account for a rotated display.
            float cx=preview.getWidth()/2f,cy=preview.getHeight()/2f;
            m.setScale(Math.max(1,ratio),Math.max(1,1f/ratio),cx,cy);
            m.postRotate(-90f*getWindowManager().getDefaultDisplay().getRotation(),cx,cy);
            preview.setTransform(m);
            surface=new Surface(tex);
            CaptureRequest.Builder request=device.createCaptureRequest(CameraDevice.TEMPLATE_PREVIEW);
            request.addTarget(surface);
            int[] modes=info.get(CameraCharacteristics.CONTROL_AF_AVAILABLE_MODES);
            if(modes!=null)for(int mode:modes)if(mode==CaptureRequest.CONTROL_AF_MODE_CONTINUOUS_PICTURE){
                request.set(CaptureRequest.CONTROL_AF_MODE,mode);break;
            }
            device.createCaptureSession(Collections.singletonList(surface),new CameraCaptureSession.StateCallback(){
                @Override public void onConfigured(CameraCaptureSession cs){
                    if(ticket!=generation||camera!=device){cs.close();return;}
                    session=cs;
                    try{cs.setRepeatingRequest(request.build(),null,main);}
                    catch(CameraAccessException|RuntimeException e){error();}
                }
                @Override public void onConfigureFailed(CameraCaptureSession cs){if(ticket==generation)error();}
            },main);
        }catch(CameraAccessException|RuntimeException e){error();}
    }

    private void capture(){
        if(!ready||!active||taking)return;
        taking=true;shutter.setEnabled(false);
        preview.performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP);
        Bitmap frame=preview.getBitmap(1080,1080);
        if(frame==null){error();return;}
        status.setText(t("Preparing frame…","फ़ोटो तैयार हो रही है…"));
        new Thread(()->{
            ByteArrayOutputStream bytes=new ByteArrayOutputStream();
            boolean ok=frame.compress(Bitmap.CompressFormat.JPEG,95,bytes);
            frame.recycle();
            runOnUiThread(()->{
                if(isDestroyed()||isFinishing())return;
                if(ok){FRAME.set(bytes.toByteArray());setResult(RESULT_OK);}
                else setResult(RESULT_FIRST_USER);
                finish();
            });
        },"camera-encode").start();
    }

    @Override public void onSensorChanged(SensorEvent e){
        if(e.sensor.getType()==Sensor.TYPE_GYROSCOPE){
            float x=e.values[0],y=e.values[1],z=e.values[2];
            rotation=.68f*rotation+.32f*(float)Math.sqrt(x*x+y*y+z*z);
            hasGyro=true;
        }else{
            float a=hasGravity?.23f:1f;
            ax+=a*(e.values[0]-ax);ay+=a*(e.values[1]-ay);az+=a*(e.values[2]-az);
            hasGravity=true;
        }
        updateHint();
    }
    private void updateHint(){
        if(!ready||taking||!active)return;
        long now=SystemClock.elapsedRealtime();
        if(now-lastHintTime<46)return;
        lastHintTime=now;
        boolean level=hasGravity && Math.hypot(ax,ay)<1.48 && az>8.7;
        boolean still=gyro==null || (hasGyro && rotation<.11);
        boolean readable=quality==FrameGuide.GOOD && now-previewAt<850;
        int id=!readable?(quality==FrameGuide.GOOD?FrameGuide.WAITING:quality):!hasGravity?0:!level?1:!still?2:auto?4:3;
        if(id!=lastHint){
            lastHint=id;
            String hint;
            switch(id){
                case 1:hint=t("Point down and level the phone","कैमरा नीचे और फ़ोन सपाट रखें");break;
                case 2:hint=t("Hold still","फ़ोन स्थिर रखें");break;
                case 3:hint=t("Level and steady","फ़ोन सीधा और स्थिर है");break;
                case 4:hint=t("Hold still for auto capture","ऑटो फ़ोटो के लिए स्थिर रखें");break;
                case FrameGuide.DARK:hint=t("Add light","रोशनी बढ़ाएँ");break;
                case FrameGuide.GLARE:hint=t("Reduce glare","चमक घटाएँ");break;
                case FrameGuide.FLAT:hint=t("Find a sharper pattern","साफ़ डिज़ाइन चुनें");break;
                case FrameGuide.MOVING:hint=t("Hold still","फ़ोन स्थिर रखें");break;
                default:hint=t("Frame a flat section","सपाट हिस्सा चुनें");
            }
            status.setText(hint);status.setTextColor(level&&still&&readable?MINT:YELLOW);
        }
        if(level&&still&&readable&&auto){
            if(steadySince==0)steadySince=now;
            if(now-steadySince>=750)capture();
        }else steadySince=0;
        finder.invalidate();
    }
    @Override public void onAccuracyChanged(Sensor s,int accuracy){}
    @Override public void onSurfaceTextureAvailable(SurfaceTexture t,int w,int h){open();}
    @Override public void onSurfaceTextureSizeChanged(SurfaceTexture t,int w,int h){}
    @Override public boolean onSurfaceTextureDestroyed(SurfaceTexture t){closeCamera();return true;}
    @Override public void onSurfaceTextureUpdated(SurfaceTexture t){
        if(!ready&&++frameCount>=3){ready=true;shutter.setEnabled(true);shutter.setAlpha(1);}
        long now=SystemClock.elapsedRealtime();
        // Reuse a 96x96 thumbnail, at most four times a second. On devices
        // without preview readback the manual shutter remains available.
        if(active && ready && !taking && now-previewAt>=250) {
            previewAt=now;
            int n=FrameGuide.SIZE;
            try {
                if(sample==null)sample=Bitmap.createBitmap(n,n,Bitmap.Config.ARGB_8888);
                if(preview.getBitmap(sample)!=null){
                    sample.getPixels(thumb,0,n,0,0,n,n);
                    quality=frameGuide.inspect(thumb);
                }else quality=FrameGuide.WAITING;
            }catch(RuntimeException e){quality=FrameGuide.WAITING;}
        }
        updateHint();
    }

    private final class Finder extends View {
        private final Paint p=new Paint(Paint.ANTI_ALIAS_FLAG);
        Finder(){super(CaptureActivity.this);}
        @Override protected void onDraw(Canvas c){
            int w=getWidth(),h=getHeight();
            p.setStrokeWidth(dp(1));p.setStyle(Paint.Style.STROKE);p.setColor(0x80FFFFFF);
            for(int i=1;i<=3;i++){
                c.drawLine(i*w/4f,0,i*w/4f,h,p);c.drawLine(0,i*h/4f,w,i*h/4f,p);
            }
            int color=lastHint>=3?MINT:YELLOW;
            p.setColor(color);p.setStrokeWidth(dp(3));p.setStrokeCap(Paint.Cap.ROUND);
            int min=dp(7),d=dp(26);
            for(int i=0;i<4;i++){
                c.drawLine(min,min,min+d,min,p);c.drawLine(min,min,min,min+d,p);c.rotate(90,w/2f,h/2f);
            }
            if(hasGravity){
                p.setStrokeWidth(dp(2));p.setShadowLayer(dp(3),0,0,0x99000000);
                c.drawCircle(w/2f,h/2f,dp(14),p);
                p.setStyle(Paint.Style.FILL);
                float k=Math.min(1f,6f/Math.max(.01f,(float)Math.hypot(ax,ay)));
                c.drawCircle(w/2f-ax*k*dp(9),h/2f+ay*k*dp(9),dp(5),p);
                p.clearShadowLayer();
            }
        }
    }
}
