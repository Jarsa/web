/**
 * Copyright 2026 Jarsa
 * License LGPL-3.0 or later (https://www.gnu.org/licenses/lgpl).
 */
import {
    contains,
    defineModels,
    fields,
    models,
    mountView,
} from "@web/../tests/web_test_helpers";
import {describe, expect, test} from "@odoo/hoot";
import {animationFrame} from "@odoo/hoot-mock";
import {queryOne} from "@odoo/hoot-dom";

describe.current.tags("desktop");

function plotlyHtml(id, y) {
    return `<div><div id="${id}" class="plotly-graph-div" style="height:100%; width:100%;"></div>
        <script type="text/javascript">
            window.plotlyTestRuns++;
            Plotly.newPlot("${id}", [{"x": [1, 2, 3], "y": ${JSON.stringify(y)}}]);
        </script></div>`;
}

class Chart extends models.Model {
    name = fields.Char();
    other = fields.Char();
    clear_chart = fields.Boolean();
    plotly_chart = fields.Text();

    _records = [
        {id: 1, name: "chart", plotly_chart: plotlyHtml("plotly_a", [2, 3, 4])},
        {id: 2, name: "empty", plotly_chart: false},
    ];

    _onChanges = {
        name(record) {
            record.plotly_chart = plotlyHtml("plotly_b", [4, 3, 2]);
        },
        clear_chart(record) {
            record.plotly_chart = false;
        },
    };
}

defineModels([Chart]);

const arch = `<form>
    <field name="name"/>
    <field name="other"/>
    <field name="clear_chart"/>
    <field name="plotly_chart" widget="plotly_chart"/>
</form>`;

test("plotly_chart widget renders the chart and updates on change", async () => {
    window.plotlyTestRuns = 0;
    await mountView({type: "form", resModel: "chart", resId: 1, arch});
    expect(".o_field_plotly_chart #plotly_a .main-svg").not.toHaveCount(0);
    expect(window.plotlyTestRuns).toBe(1);

    await contains(".o_field_widget[name=other] input").edit("same chart");
    await animationFrame();
    expect(".o_field_plotly_chart #plotly_a .main-svg").not.toHaveCount(0);
    expect(window.plotlyTestRuns).toBe(1);
    const chartA = queryOne(".o_field_plotly_chart #plotly_a");
    expect(chartA._fullLayout).not.toBe(undefined);

    await contains(".o_field_widget[name=name] input").edit("changed");
    await animationFrame();
    expect(".o_field_plotly_chart #plotly_a").toHaveCount(0);
    expect(".o_field_plotly_chart #plotly_b .main-svg").not.toHaveCount(0);
    expect(window.plotlyTestRuns).toBe(2);
    // The previous chart is purged before drawing the new one
    expect(chartA._fullLayout).toBe(undefined);

    await contains(".o_field_widget[name=clear_chart] input").click();
    await animationFrame();
    expect(".o_field_plotly_chart .plotly-graph-div").toHaveCount(0);
});

test("plotly_chart widget with an empty value", async () => {
    window.plotlyTestRuns = 0;
    await mountView({type: "form", resModel: "chart", resId: 2, arch});
    expect(".o_field_plotly_chart").toHaveCount(1);
    expect(".o_field_plotly_chart .plotly-graph-div").toHaveCount(0);
    expect(window.plotlyTestRuns).toBe(0);
});
