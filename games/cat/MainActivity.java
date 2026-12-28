package studio.apkjet.cat;
import android.app.Activity;
import android.os.Bundle;
import android.content.Context;
import android.view.View;
import android.view.MotionEvent;
import android.graphics.Canvas;
import android.graphics.Paint;
public final class MainActivity extends Activity {
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        setContentView(new StarBoard(this));
    }
}
final class StarBoard extends View {
    final Paint p = new Paint(1);
    int level = 1, steps = 0, board = 511, hints = 0, hint = -1;
    final int[] patterns = {16,257,84,387,231,285,126,469,495,511};
    final int[] mask = {11,23,38,89,186,308,200,464,416};
    final int[] history = new int[512];
    final int[] star = {16,56,56,511,254,124,124,238,198,130};
    final String[] kitten = {
       "02200000000000220","02320000000002320","02432222222223420",
       "02423325252533240","02233335252533320","02333333333333320",
       "02331113333311120","02331413343314120","02331114424411120",
       "00255444414445520","00022444444442200","00000222222220000"
    };
    float scale=1f, dx, dy;
    StarBoard(Context ctx){ super(ctx); start(); }
    void start(){
        board=511; steps=0; hint=-1;
        hints = patterns[(level-1)%10];
        for(int i=0;i<9;i++) if((hints & (1<<i))!=0) board ^= mask[i];
        invalidate();
    }
    void rect(Canvas c, float x, float y, float w, float h, int color){
        p.setColor(color); c.drawRect(x,y,x+w,y+h,p);
    }
    void disc(Canvas c, int x, int y, int r, int color){
        p.setColor(color); c.drawCircle(x,y,r,p);
    }
    void text(Canvas c,String s,int x,int y,int size,int col){
        p.setTextSize(size);p.setColor(col);float left=x-s.length()*size*0.235f; if(size==29)left=x-s.length()*size*0.299f; c.drawText(s,left,y,p);
    }
    void kitty(Canvas c){
        disc(c,180,67,46,0xff8174cd);disc(c,180,65,45,0xfff4f3ff);
        disc(c,180,65,41,0xff3a316e);
        for(int j=0;j<12;j++) for(int i=0;i<17;i++){
            char b=kitten[j].charAt(i);
            if(b=='0') continue;
            int col = b=='1'?0xff201738:b=='2'?0xffb34b23:b=='3'?0xffffab4c:b=='4'?0xfffff0c6:0xffff806d;
            rect(c,146+i*4,44+j*4,4.1f,4.1f,col);
        }
        rect(c,149,34,12,4,0xfff8fbff);rect(c,145,38,7,5,0xfff8fbff);
        rect(c,131,60,7,19,0xff71efdf);rect(c,222,60,7,19,0xff71efdf);
    }
    void drawStar(Canvas c,int x,int y, boolean on){
        int color = on ? 0xffffdf5f : 0xff5b5796;
        for(int j=0;j<10;j++)for(int i=0;i<9;i++){
            if((star[j] & (1<<i))!=0) rect(c,x+i*5,y+j*5,5.1f,5.1f,on&&j>6?0xffff9e37:color);
        }
        if(on){rect(c,x+16,y+18,5,8,0xfffff6bd);rect(c,x+20,y+8,4,12,0xfffff6bd);}
    }
    @Override protected void onDraw(Canvas c){
        rect(c,0,0,getWidth(),getHeight(),0xff120e2c);
        scale=Math.min(getWidth()/360f,getHeight()/640f);
        if(scale<=0) return;
        dx=(getWidth()-360*scale)/2;dy=(getHeight()-640*scale)/2;
        c.save(); c.translate(dx,dy);c.scale(scale,scale);
        for(int i=0;i<90;i++){
            int x=(i*47+11)%357,y=(i*17*i+25)%633;
            rect(c,x,y,2,2,i%4==0?0xffffde95:0xff655898);
        }
        disc(c,45,93,18,0xff5d45ac);disc(c,41,89,15,0xffa383f7);
        rect(c,19,93,53,3,0xffdc9edb);
        disc(c,305,50,12,0xffff957e);disc(c,301,46,9,0xffffcf8a);
        kitty(c);
        text(c,"MÈO SAO",180,147,29,0xffffd976);
        text(c,"Màn "+level+"    /    "+steps+" lượt chạm",180,175,15,0xffd5c9ff);
        for (int i=0;i<9;i++){
            int x=25+(i%3)*106,y=195+(i/3)*106;
            boolean on=(board&(1<<i))!=0;
            rect(c,x,y+4,98,98,0xff080723);
            rect(c,x,y,98,98,hint==i?0xff68ffec:on?0xffab75e7:0xff41396d);
            rect(c,x+3,y+3,92,92,on?0xff593374:0xff28224c);
            drawStar(c,x+27,y+22,on);
        }
        if(board==511){
            text(c,level==10?"Đã thắp sáng cả bầu trời!":"Tuyệt lắm, đủ 9 sao rồi!",180,542,19,0xffffde76);
            rect(c,26,559,308,53,0xff68f4d5);
            text(c, level==10?"Chơi từ đầu":"Màn tiếp theo",180,592,18,0xff211e43);
        } else {
            text(c,"Thắp sáng 9 sao. Chạm để đổi sao",180,534,15,0xfff0eeff);
            text(c,"đã chọn và các sao kề ngang, dọc.",180,554,15,0xfff0eeff);
            for(int i=0;i<3;i++){
                int x=25+i*106;
                rect(c,x,573,98,44,i==2?0xff7cf6da:0xff3c326c);
                text(c,i==0?"Đặt lại":i==1?"Hoàn tác":"Gợi ý",x+49,601,15,i==2?0xff201538:0xffe6dfff);
            }
        }
        c.restore();
    }
    void toggle(int i){ board ^= mask[i]; hints ^= 1<<i; hint=-1; }
    @Override public boolean onTouchEvent(MotionEvent e){
        if(e.getAction()!=0) return true;
        int x=(int)((e.getX()-dx)/scale),y=(int)((e.getY()-dy)/scale);
        if(board==511){
            if(y>=559 && y<615 && x>=25 && x<335){ level=level%10+1; start(); }
            return true;
        }
        if(x>=25 && x<335 && y>=195 && y<505){
            int i=(x-25)/106+((y-195)/106)*3;
            if(steps<512){history[steps]=i; steps++;toggle(i);}
        }else if(y>=570 && y<625){
            if(x<128)start();
            else if(x<234){if(steps>0){steps--;toggle(history[steps]);}}
            else for(int i=0;i<9;i++){ if((hints&(1<<i))!=0){hint=i;break;} }
        }
        invalidate();return true;
    }
}
