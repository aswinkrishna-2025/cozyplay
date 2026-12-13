package io.github.aswinkrishna2025.cozyplay;
import android.app.Activity;
import android.content.Intent;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.util.regex.*;

public final class MainActivity extends Activity {
 private static final String HOME="https://aswinkrishna-2025.github.io/cozyplay/";
 private static final String ID="[a-fA-F0-9]{8}(?:-[a-fA-F0-9]{4}){3}-[a-fA-F0-9]{12}";
 private static final Pattern INVITE=Pattern.compile(Pattern.quote(HOME)+"#"+ID+"[.]"+ID);
 private WebView web;
 private FrameLayout root;
 private ValueCallback<Uri[]> picker;
 private View custom;
 private WebChromeClient.CustomViewCallback customDone;
 private String link(Intent i){
  if(i!=null&&Intent.ACTION_SEND.equals(i.getAction())){
   String text=i.getStringExtra(Intent.EXTRA_TEXT);
   if(text!=null){Matcher m=INVITE.matcher(text);if(m.find())return m.group();}
  }
  return HOME;
 }
 @Override protected void onCreate(Bundle state){
  super.onCreate(state);
  getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
  root=new FrameLayout(this);root.setBackgroundColor(0xff100f17);
  web=new WebView(this);web.setBackgroundColor(0xff100f17);root.addView(web);
  setContentView(root);
  if(Build.VERSION.SDK_INT>=35)root.setOnApplyWindowInsetsListener((v,w)->{
   android.graphics.Insets insets=w.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
   v.setPadding(insets.left,insets.top,insets.right,insets.bottom);return w;
  });
  WebSettings s=web.getSettings();
  s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);
  s.setAllowFileAccess(false);s.setAllowContentAccess(true);
  s.setMediaPlaybackRequiresUserGesture(false);
  s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){
    return !request.getUrl().toString().startsWith(HOME);
   }
   @Override public void onReceivedError(WebView view,WebResourceRequest request,WebResourceError err){
    if(request.isForMainFrame())Toast.makeText(MainActivity.this,"Check your connection and reopen Cozyplay.",Toast.LENGTH_LONG).show();
   }
  });
  web.setWebChromeClient(new WebChromeClient(){
   @Override public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> callback,FileChooserParams params){
    if(w.getUrl()==null||!w.getUrl().startsWith(HOME))return false;
    if(picker!=null)picker.onReceiveValue(null);
    picker=callback;
    Intent select=new Intent(Intent.ACTION_OPEN_DOCUMENT);
    select.setType("video/*");select.addCategory(Intent.CATEGORY_OPENABLE);
    try{startActivityForResult(select,91);}
    catch(android.content.ActivityNotFoundException e){picker=null;callback.onReceiveValue(null);}
    return true;
   }
   @Override public void onShowCustomView(View v,CustomViewCallback cb){
    if(custom!=null){cb.onCustomViewHidden();return;}
    custom=v;customDone=cb;root.addView(v,new FrameLayout.LayoutParams(-1,-1));bars();
   }
   @Override public void onHideCustomView(){hideCustom();}
  });
  bars();web.loadUrl(link(getIntent()));
 }
 @Override protected void onNewIntent(Intent intent){
  super.onNewIntent(intent);
  String target=link(intent);
  if(!HOME.equals(target))new android.app.AlertDialog.Builder(this).setTitle("Join this room?")
   .setMessage("This will leave your current room.").setNegativeButton("Cancel",null)
   .setPositiveButton("Join",(d,n)->{web.loadUrl(target);web.postDelayed(()->web.reload(),250);}).show();
 }
 private void bars(){
  boolean wide=custom!=null||getResources().getConfiguration().orientation==Configuration.ORIENTATION_LANDSCAPE;
  if(Build.VERSION.SDK_INT>=30){
   WindowInsetsController ctrl=getWindow().getInsetsController();
   if(ctrl!=null){
    ctrl.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
    if(wide)ctrl.hide(WindowInsets.Type.systemBars());else ctrl.show(WindowInsets.Type.systemBars());
   }
  }else getWindow().getDecorView().setSystemUiVisibility(wide?View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY:View.SYSTEM_UI_FLAG_VISIBLE);
 }
 @Override public void onConfigurationChanged(Configuration config){super.onConfigurationChanged(config);bars();}
 @Override public void onWindowFocusChanged(boolean focus){super.onWindowFocusChanged(focus);if(focus)bars();}
 private void hideCustom(){
  if(custom==null)return;root.removeView(custom);custom=null;
  customDone.onCustomViewHidden();bars();
 }
 @Override protected void onActivityResult(int id,int result,Intent data){
  super.onActivityResult(id,result,data);
  if(id==91&&picker!=null){
   Uri u=result==RESULT_OK&&data!=null?data.getData():null;
   picker.onReceiveValue(u!=null&&"content".equals(u.getScheme())?new Uri[]{u}:null);picker=null;
  }
 }
 @Override public void onBackPressed(){if(custom!=null)hideCustom();else super.onBackPressed();}
 @Override protected void onDestroy(){root.removeAllViews();web.destroy();super.onDestroy();}
}
