import { LazyImage } from "@adminui-dev/antd-layout"
import type {ThemeSkin} from "@adminui-dev/antd-layout"
import { Grid } from "antd"

const { useBreakpoint } = Grid

const skinBgStyles:React.CSSProperties = {
    position:"absolute",
    inset:"0",
    backgroundColor:"#fbfbfb",
}
const imgStyles:React.CSSProperties = {
    position:"absolute",
    transition:"width 0.3s, height 0.3s, opaticy 0.3s"
}
const ImageBackground=()=>{  
    const { xs } = useBreakpoint()
    const leftStyle = xs ? {"height":"100%"} : {"width:":"260px"}    
    return (
       <div style={skinBgStyles}>
            <LazyImage style={{...leftStyle,...imgStyles,top:"0px"}} src="/images/skins/blue-sky/bg-top-left.webp" alt="bg-top-left.webp" />
            <LazyImage style={{...imgStyles,top:"0px",right:"0px"}} src="/images/skins/blue-sky/bg-top-right.webp" alt="bg-bottom-right.webp" />
            <LazyImage style={{...imgStyles,bottom:"0px",left:"0px"}} src="/images/skins/blue-sky/bg-bottom-left.webp" alt="bg-bottom-left.webp" />
        </div>
    )
}
const skin:ThemeSkin = {
    "name":"blueSkyLight",    
    "skinType":"system",
    "author":"adminui.dev",
    "description":"Bright blue sky themed skin",
    "backgroundColor":"#fbfbfb",    
    "layoutConfig":{
        "theme":"light",
        "primaryColor":"#4dbae9",     
        "colorLink":"#1f8fbe",   
        "noneHeader":false,
        "hideBorder":false,
        "asideBlur":true,
        "headerBlur":true,
        "largeBrand":true,
        "containerBlur":true,
        "menuItemSelectColor":"primary",
    },    
    "antdToken":{
        "colorBgBase": "#f4fafd",
        "colorTextBase": "#010d13"
    },     
    "logo":"/images/skins/blue-sky/app-logo-light.webp",
    "icon":"/images/skins/blue-sky/skin-icon-light.webp",
    "backgroundContent":<ImageBackground  />
}
export default skin