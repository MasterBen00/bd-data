// Tree-shaken ECharts: only what our charts use. Imported lazily (dynamic import)
// so the first paint never waits for the chart library.
import * as echarts from 'echarts/core'
import { BarChart, LineChart } from 'echarts/charts'
import { GridComponent, TooltipComponent, LegendComponent, TitleComponent, GraphicComponent, MarkLineComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([LineChart, BarChart, GridComponent, TooltipComponent, LegendComponent, TitleComponent, GraphicComponent, MarkLineComponent, CanvasRenderer])

export default echarts
export type ECharts = ReturnType<typeof echarts.init>
