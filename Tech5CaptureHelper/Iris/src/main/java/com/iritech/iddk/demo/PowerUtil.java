package main.java.com.iritech.iddk.demo;


import com.ekemp.m8hub.Misc;

public class PowerUtil {
    public static void  powerUp(boolean isOpen){
        Misc.nativeT80hub(isOpen);
        Misc.nativeT80UsbA(isOpen);
    }
}
