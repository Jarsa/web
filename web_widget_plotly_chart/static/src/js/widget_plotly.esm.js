import {
    Component,
    markup,
    onMounted,
    onPatched,
    onWillStart,
    onWillUnmount,
    signal,
    useProps,
} from "@odoo/owl";
import {_t} from "@web/core/l10n/translation";
import {loadJS} from "@web/core/assets";
import {registry} from "@web/core/registry";
import {standardFieldProps} from "@web/views/fields/standard_field_props";

export class PlotlyChartWidget extends Component {
    static template = "web_widget_plotly_chart.PlotlyChartWidgetField";
    props = useProps(standardFieldProps);
    widget = signal.ref();

    setup() {
        onWillStart(() =>
            loadJS("/web_widget_plotly_chart/static/src/lib/plotly/plotly-4.1.1.min.js")
        );
        onMounted(() => this.drawChart());
        onPatched(() => this.drawChart());
        onWillUnmount(() => this.purgeChart());
    }

    get chart() {
        const value = this.props.record.data[this.props.name] || "";
        if (value !== this.parsedValue) {
            const value_html = new DOMParser().parseFromString(value, "text/html");
            this.parsedValue = value;
            this.parsedChart = {
                div: markup(
                    value_html.querySelector(".plotly-graph-div")?.outerHTML || ""
                ),
                script: value_html.querySelector("script")?.textContent || "",
            };
        }
        return this.parsedChart;
    }

    drawChart() {
        const chart = this.chart;
        if (chart === this.drawnChart) {
            return;
        }
        this.purgeChart();
        this.drawnChart = chart;
        // eslint-disable-next-line no-new-func -- runs the plotly script generated server side
        new Function(chart.script)();
        this.chartDiv = this.widget().querySelector(".plotly-graph-div");
    }

    purgeChart() {
        if (this.chartDiv) {
            window.Plotly.purge(this.chartDiv);
        }
        this.chartDiv = null;
    }
}

export const plotlyChartWidget = {
    component: PlotlyChartWidget,
    displayName: _t("Plotly Chart"),
    supportedTypes: ["char", "text"],
};

registry.category("fields").add("plotly_chart", plotlyChartWidget);
