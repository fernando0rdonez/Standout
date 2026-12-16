// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui/Button";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { GroupedList, ListRow } from "@/components/ui/GroupedList";
import { Score } from "@/components/ui/Score";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { StatusDot } from "@/components/ui/StatusDot";
import { Switch } from "@/components/ui/Switch";

afterEach(cleanup);

function ControlledSwitch() {
  const [checked, setChecked] = useState(false);
  return <Switch label="Use this rewrite" checked={checked} onChange={setChecked} />;
}

function Segments({ tabs }: { tabs?: boolean }) {
  const [value, setValue] = useState("one");
  const options = ["one", "two"].map((id) => ({ value: id, label: id, controls: tabs ? `${id}-panel` : undefined }));
  return <SegmentedControl label="Pick" tabs={tabs} options={options} value={value} onChange={setValue} />;
}

describe("UI components", () => {
  it("Score has the final value without waiting", () => {
    const { container } = render(<Score value={69} />);
    expect(container.textContent).toBe("69 /100");
  });

  it("Switch toggles aria-checked on click and on Space", async () => {
    const user = userEvent.setup();
    render(<ControlledSwitch />);
    const control = screen.getByRole("switch", { name: "Use this rewrite" });
    expect(control.getAttribute("aria-checked")).toBe("false");
    await user.click(control);
    expect(control.getAttribute("aria-checked")).toBe("true");
    await user.keyboard(" ");
    expect(control.getAttribute("aria-checked")).toBe("false");
  });

  it.each([
    { tabs: false, group: "radiogroup", option: "radio", state: "aria-checked" },
    { tabs: true, group: "tablist", option: "tab", state: "aria-selected" },
  ])("SegmentedControl moves the selection with the arrow keys ($group)", async ({ tabs, group, option, state }) => {
    const user = userEvent.setup();
    render(<Segments tabs={tabs} />);
    expect(screen.getByRole(group, { name: "Pick" })).toBeTruthy();
    const two = screen.getByRole(option, { name: "two" });
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(two.getAttribute(state)).toBe("true");
    expect(document.activeElement).toBe(two);
    await user.keyboard("{ArrowRight}");
    expect(two.getAttribute(state)).toBe("false");
    expect(two.getAttribute("aria-controls")).toBe(tabs ? "two-panel" : null);
  });

  it("renders Button, ListRow, StatusDot and Eyebrow with their semantics", async () => {
    const onClick = vi.fn();
    render(
      <>
        <Button href="/check">Go</Button>
        <Button onClick={onClick}>Do</Button>
        <GroupedList>
          <ListRow selected onClick={onClick}>Picked</ListRow>
          <ListRow href="/results">Open</ListRow>
          <ListRow>Plain</ListRow>
        </GroupedList>
        <StatusDot status="met" label="Met" />
        <Eyebrow>Must-haves</Eyebrow>
      </>,
    );
    expect(screen.getByRole("link", { name: "Go" }).getAttribute("href")).toBe("/check");
    await userEvent.click(screen.getByRole("button", { name: "Do" }));
    await userEvent.click(screen.getByRole("button", { name: "Picked", pressed: true }));
    expect(onClick).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("link", { name: "Open" }).getAttribute("href")).toBe("/results");
    expect(screen.queryByRole("button", { name: "Plain" })).toBeNull();
    expect(screen.getByRole("img", { name: "Met" })).toBeTruthy();
    expect(screen.getByText("Must-haves")).toBeTruthy();
  });
});
