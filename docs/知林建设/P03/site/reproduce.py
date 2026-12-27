"""理林 P03 实验复核，Python 3.9+，仅用标准库。

python reproduce.py
python reproduce.py --csv samples.csv

独立计算 12 课的默认参数与结果。若脚本旁有 benchmarks.json，按名称逐项
比较，缺项、参数不符、超差或自检失败均返回非零。单独复制本脚本也能复算。
双精度默认容差 abs=1e-11、rel=1e-10，个别舍入量与收敛阶见 TOL。

CSV 为长表，每行是一个给定自变量下的一项结果。u 表示选定基准单位后
的无量纲数，1 为纯数。A06 取 μ=r₀=1，G、H 取 ℏ=1，其余按列标注。
采样数据均由本脚本直接计算，不使用网页或文件中的数值作计算输入。
"""
import argparse
import cmath
import csv
import json
import sys
from math import (asin, atan2, cos, exp, fsum, hypot, isclose, isfinite,
                  log, log2, pi, radians, sin, sqrt, tan)
from pathlib import Path

BASE = Path(__file__).resolve().with_name("benchmarks.json")
DEFAULT = (1e-11, 1e-10)  # 绝对、相对
TOL = {
    ("A06", "最大比能绝对漂移"): (2e-13, 0),
    ("A06", "比角动量绝对误差"): (2e-13, 0),
    ("C04", "末态最大误差 · μm"): (5e-11, 0),
    ("G06", "观测收敛阶"): (5e-9, 0),  # 误差相除后再取对数
}


def check(test, message):
    if not test:
        raise ValueError(message)


def rows(out, lesson, series, variable, unit, value, *fields):
    for name, result_unit, result in fields:
        check(isfinite(result), lesson + " 采样出现非有限值")
        out.append((lesson, series, variable, unit, value, name, result_unit, result))


def projectile(out):
    # 先定位最高点，再对下降段的 y(t) 求零点。
    u, angle, g = 20, 30, 9.81
    vx, vy = u*cos(radians(angle)), u*sin(radians(angle))
    def height(t):
        return (vy - g*t/2)*t
    top = vy/g
    lo, hi = top, 3*top
    for _ in range(60):
        t = (lo + hi)/2
        if height(t) > 0:
            lo = t
        else:
            hi = t
    tf = (lo + hi)/2
    for i in range(41):
        t = tf*i/40
        rows(out, "A02", "30°", "时间 t", "s", t, ("水平位移 x", "m", vx*t),
             ("高度 y", "m", height(t)), ("竖直速度 vy", "m/s", vy-g*t))
    return ({"初速 · m/s": u, "仰角 · °": angle, "重力加速度 · m/s²": g},
            {"飞行时间 · s": tf, "射程 · m": vx*tf, "最大高度 · m": height(top)})


def oscillator(out):
    # 四阶 Runge–Kutta 积分，用相邻同向过零时刻的间隔测周期。
    m, k, x0, time = 1, 4, 1, 1
    x, v = x0, 0
    n = 4096
    h = time/n
    crossings = []
    def acc(x):
        return -k*x/m
    for i in range(4*n+1):
        t = i*h
        if i % (n//16) == 0:
            rows(out, "A04", "无阻尼", "时间 t", "s", t, ("位移 x", "m", x),
                 ("速度 v", "m/s", v), ("机械能", "J", (m*v*v+k*x*x)/2))
        if i == n:
            xt, vt = x, v
        dx1, dv1 = v, acc(x)
        dx2, dv2 = v+h*dv1/2, acc(x+h*dx1/2)
        dx3, dv3 = v+h*dv2/2, acc(x+h*dx2/2)
        dx4, dv4 = v+h*dv3, acc(x+h*dx3)
        xnext = x+h*(dx1+2*dx2+2*dx3+dx4)/6
        if x > 0 >= xnext:
            crossings.append(t+h*x/(x-xnext))
        x = xnext
        v += h*(dv1+2*dv2+2*dv3+dv4)/6
    check(len(crossings) == 2, "A04 过零计数异常")
    return ({"质量 m · kg": m, "刚度 k · N/m": k, "初位移 · m": x0, "时刻 t · s": time},
            {"周期 · s": crossings[1]-crossings[0], "位移 · m": xt, "速度 · m/s": vt,
             "动能 · J": m*vt**2/2, "总能量 · J": (m*vt**2+k*xt**2)/2})


def orbit(out):
    # 半步速度交错的蛙跳法与网页速度 Verlet 等价。用解析圆轨道额外验证收敛。
    v0, duration, n = 1, 2*pi, 2000
    energy = v0**2/2 - 1
    def advance(count):
        h = duration/count
        x, y, vx, vy = 1., 0., 0., float(v0)
        ux, uy = -h/2, float(v0)
        drift = 0.
        for i in range(count+1):
            if i:
                x += h*ux
                y += h*uy
                f = -h/hypot(x, y)**3
                vx, vy = ux+f*x/2, uy+f*y/2
                ux, uy = ux+f*x, uy+f*y
            e = (vx*vx+vy*vy)/2-1/hypot(x, y)
            drift = max(drift, abs(e-energy))
            if count == n and i % 20 == 0:
                t = i*h
                rows(out, "A06", "圆轨道", "时间 t", "u", t, ("位置 x", "u", x),
                     ("位置 y", "u", y), ("比能", "u", e),
                     ("位置误差", "u", hypot(x-cos(t), y-sin(t))))
        return hypot(x,y), hypot(x-1,y), drift, abs(x*vy-y*vx-v0)
    r, distance, drift, momentum = advance(n)
    check(3.99 < distance/advance(2*n)[1] < 4.01, "A06 圆轨道未达到二阶收敛")
    return ({"初始切向速度": v0, "积分时长": duration, "步数": n},
            {"初始比能": energy, "终点半径": r, "相对起点距离": distance,
             "最大比能绝对漂移": drift, "比角动量绝对误差": momentum})


def rod(out):
    # 单一正弦模的差分递推有闭式相位。解析相位和离散相位分开计算。
    length, c, n, N, s = 1, 5000, 1, 80, .8
    steps = round(2*N/s)
    dt, frequency = s*length/(N*c), n*c/(2*length)
    phase = 2*asin(s*sin(n*pi/(2*N)))
    error = 0.
    for i in range(0, steps+1, 10):
        for j in range(N+1):
            start = 100*sin(n*pi*j/N)
            num = start*cos(phase*i)
            ref = start*cos(2*pi*frequency*i*dt)
            if i == steps:
                error = max(error, abs(num-ref))
            if j == N//2:
                rows(out, "C04", "杆中点", "时间 t", "μs", i*dt*1e6,
                     ("差分位移", "μm", num), ("连续位移", "μm", ref))
    return ({"杆长 · m": length, "波速 · m/s": c, "模态 n": n, "网格区间数 N": N,
             "Courant 数": s},
            {"模态频率 · Hz": frequency, "步长 · μs": dt*1e6,
             "计算时长 · μs": steps*dt*1e6, "末态最大误差 · μm": error})


def interval(out):
    # 光锥坐标 T+x、T−x 在洛伦兹变换下分别乘互逆因子。
    T, x, beta = 5, 3, .6
    def boost(t, x, b):
        a = sqrt((1-b)/(1+b))
        u, v = a*(t+x), (t-x)/a
        return (u+v)/2, (u-v)/2
    for t0, x0, label in ((T,x,"类时"), (3,5,"类空"), (5,-5,"类光")):
        for i in range(-18, 19):
            b = i/20
            t1, x1 = boost(t0, x0, b)
            ds = (x1-t1)*(x1+t1)
            check(abs(ds-(x0*x0-t0*t0)) < 1e-10, "D03 变换破坏间隔")
            rows(out, "D03", f"{label} ({t0},{x0}) m", "相对速度比 β", "1", b,
                 ("cΔt′", "m", t1), ("Δx′", "m", x1), ("间隔平方", "m²", ds))
    t1, x1 = boost(T, x, beta)
    before, after = x*x-T*T, x1*x1-t1*t1
    return ({"cΔt · m": T, "Δx · m": x, "相对速度 β": beta},
            {"cΔt′ · m": t1, "Δx′ · m": x1, "原间隔平方 · m²": before,
             "新间隔平方 · m²": after, "不变量绝对偏差 · m²": abs(before-after)})


def box(out):
    # 对网格正弦模求积归一化，通过动能二次型积分求能级。
    length, m, level, pos = 1, 1, 1, .5
    N = 256
    for L in (.5, 1, 1.5, 2, 2.5, 3):
        for n in range(1, 5):
            k = n*pi/L
            norm2 = L/N*fsum(sin(k*j*L/N)**2 for j in range(N))
            energy = L/N*fsum((k*cos(k*j*L/N))**2 for j in range(N))/(2*m*norm2)
            rows(out, "G01", f"n={n}", "阱宽 L", "u", L, ("能级", "u", energy))
            if L == length and n == level:
                E, psi = energy, sin(k*pos*L)/sqrt(norm2)
    return ({"阱宽 L": length, "质量 m": m, "能级 n": level, "采样位置 x/L": pos},
            {"能级 Eₙ": E, "内部节点数": level-1, "波函数值": psi, "概率密度": psi**2})


def well(out):
    # 由边界相位式 z+arcsin(z/z0)=(j+1)π/2 求根，避开正切函数的极点。
    a, depth, m = 1, .5, 1
    for V in (.1, .25, .5, 1, 2, 4, 8, 12, 16):
        z0 = a*sqrt(2*m*V)
        j = 0
        while j*pi/2 < z0:
            lo, hi = 0., z0
            for _ in range(64):
                z = (lo+hi)/2
                if z+asin(z/z0) < (j+1)*pi/2:
                    lo = z
                else:
                    hi = z
            E = z*z/(2*m*a*a)-V
            decay = sqrt(-2*m*E)
            residual = abs((z*tan(z) if j%2 == 0 else -z/tan(z))-decay*a)
            check(residual < 1e-10, "G02 边界匹配失败")
            rows(out, "G02", f"第{j+1}态", "深度 V₀", "u", V,
                 ("束缚态能量", "u", E), ("衰减长度", "u", 1/decay))
            if V == depth and j == 0:
                result = {"基态 ka": z, "基态能量": E, "基态衰减长度": 1/decay,
                          "基态匹配残差": residual}
            j += 1
        if V == depth:
            result["束缚态数"] = j
    return {"半宽 a": a, "深度 V₀": depth, "质量 m": m}, result


def barrier(out):
    # 令右端出射振幅为 1，逆向传播 (ψ,ψ') 后在左端分解入射、反射振幅。
    V, energy, width = 2, 1, 1
    for E in (.5, 1, 2, 3):
        k, q = sqrt(2*E), cmath.sqrt(2*(E-V))
        for i in range(33):
            a = i/8
            c = cmath.cos(q*a)
            s = cmath.sin(q*a)/q if q else a
            psi, deriv = c-1j*k*s, q*q*s+1j*k*c
            inc, ref = (psi+deriv/(1j*k))/2, (psi-deriv/(1j*k))/2
            T, R = 1/abs(inc)**2, abs(ref/inc)**2
            check(abs(T+R-1) < 1e-12, "G03 流量不守恒")
            rows(out, "G03", f"E={E}", "势垒宽度 a", "u", a,
                 ("透射率 T", "1", T), ("反射率 R", "1", R))
            if E == energy and a == width:
                result = {"透射率 T": T, "反射率 R": R, "自然对数 ln T": log(T)}
    return {"势垒高度 V₀": V, "入射能量 E": energy, "宽度 a": width}, result


def packet(out):
    # 截取动量区间 [p₀−6,p₀+6]，直接 Fourier 求积传播自由波包，检查范数。
    sigma, p0, target, position = 1, 2, 2, 4
    dp, dx = 1/32, 1/8
    spectrum = [(p0+i*dp, (2*sigma**2/pi)**.25*exp(-(sigma*i*dp)**2))
                for i in range(-192, 193)]
    dp_std = sqrt(dp*fsum((p-p0)**2*f*f for p, f in spectrum))
    for t in range(5):
        modes = [(p, f*cmath.exp(-.5j*t*p*p)*dp/sqrt(2*pi)) for p,f in spectrum]
        rho = {}
        for i in range(-192, 193):
            x = p0*t+i*dx
            rho[x] = abs(sum(f*cmath.exp(1j*p*x) for p,f in modes))**2
            if i % 4 == 0:
                rows(out, "G04", f"t={t}", "位置 x", "u", x, ("概率密度", "u", rho[x]))
        norm = fsum(rho.values())*dx
        check(abs(norm-1) < 1e-10, "G04 波包未归一化")
        center = fsum(x*r for x, r in rho.items())*dx/norm
        spread = sqrt(fsum((x-center)**2*r for x, r in rho.items())*dx/norm)
        rows(out, "G04", "矩", "时间 t", "u", t, ("中心", "u", center),
             ("标准差", "u", spread), ("总概率", "1", norm))
        if t == target:
            result = {"波包中心": center, "位置标准差": spread, "最大密度": max(rho.values()),
                      "采样点密度": rho[position], "动量标准差": dp_std}
    return {"初始标准差 σ₀": sigma, "平均动量 p₀": p0, "时刻 t": target,
            "采样位置 x": position}, result


def quantum_oscillator(out):
    # 用归一化 Hermite 函数递推，在 y=√(mω)x 上数值积分动能、势能和位置矩。
    stiffness, m, level = 4, 1, 0
    for k in (.25, 1, 2, 4, 8, 16):
        alpha = (m*k)**.25
        dy = 1/32
        levels = []
        for n in range(5):
            norm = energy = mean2 = 0.
            for j in range(-320, 321):
                y = j*dy
                prev, f = 0., pi**(-.25)*exp(-y*y/2)
                for l in range(1,n+1):
                    prev, f = f, sqrt(2/l)*y*f-sqrt((l-1)/l)*prev
                derivative = sqrt(2*n)*prev-y*f
                norm += dy*f*f
                mean2 += dy*f*f*(y/alpha)**2
                energy += dy*(alpha*derivative)**2/(2*m)
            check(abs(norm-1) < 1e-12, "G05 谐振子归一化失败")
            levels.append(energy+k*mean2/2)
            rows(out, "G05", f"n={n}", "刚度 k", "u", k,
                 ("能级", "u", levels[-1]), ("均方位置", "u", mean2))
            if n == level and k == stiffness:
                x2 = mean2
        if k == stiffness:
            result = {"基态能": levels[0], "所选能级": levels[level],
                      "相邻能隙": levels[level+1]-levels[level], "该态均方位置": x2}
    return {"刚度 k": stiffness, "质量 m": m, "量子数 n": level}, result


def grid_spectrum(out):
    # 三对角矩阵主子式的 Sturm 序列。缩放后对角为 2，副对角为 −1。
    N, level, L = 32, 1, 1
    exact = (level*pi/L)**2/2
    energies = {}
    for n in (16, 32, 64, 128, 256):
        lo, hi = 0., 4.
        for _ in range(64):
            x = (lo+hi)/2
            a, b = 0., 1.
            last, count = 1, 0
            for _ in range(n-1):
                a, b = b, (2-x)*b-a
                if b != 0:
                    sign = 1 if b > 0 else -1
                    count += sign != last
                    last = sign
            if count < level:
                lo = x
            else:
                hi = x
        energies[n] = x*(n/L)**2/2
        rows(out, "G06", "三对角谱", "区间数 N", "1", n, ("最低能级", "u", energies[n]),
             ("绝对误差", "u", abs(energies[n]-exact)))
    diff = abs(energies[N]-exact)
    order = log2(diff/abs(energies[2*N]-exact))
    return ({"区间数 N": N, "能级 n": level, "阱宽 L": L},
            {"解析能级": exact, "N 网格能级": energies[N], "2N 网格能级": energies[2*N],
             "粗网格绝对误差": diff, "观测收敛阶": order})


def mirror(out):
    # 旋转正交基使两态矩阵对角，显式计算两个基向量的能量期望。
    delta, J, eps = .75, 1, .05
    def diagonal(d):
        angle = atan2(J,-d)/2
        a,b = cos(angle),sin(angle)
        ground = d*(a*a-b*b)-2*J*a*b
        excited = d*(b*b-a*a)+2*J*a*b
        return excited-ground, a*a
    for i in range(-8,9):
        d = i/4
        gap, p = diagonal(d)
        reverse, q = diagonal(-d)
        check(abs(gap-reverse) < 1e-12, "H06 镜像改变了谱")
        rows(out, "H06", "镜像", "偏置 δ", "u", d, ("能隙", "u", gap),
             ("左井概率", "1", p), ("镜像左井概率", "1", q),
             ("分离余量", "1", abs(p-q)-2*eps))
        if d == delta:
            result = {"两解共有能隙": gap, "基态左井概率": p, "镜像基态左井概率": q,
                      "分离余量": abs(p-q)-2*eps}
    return {"偏置 δ": delta, "耦合 J": J, "概率误差上界 ε": eps}, result


CASES = {"A02": projectile, "A04": oscillator, "A06": orbit, "C04": rod,
         "D03": interval, "G01": box, "G02": well, "G03": barrier,
         "G04": packet, "G05": quantum_oscillator, "G06": grid_spectrum, "H06": mirror}


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--csv", type=Path, help="写入 UTF-8 CSV 采样表")
    args = parser.parse_args()
    baseline, samples = {}, []
    compare = BASE.exists()
    if compare:
        for entry in json.loads(BASE.read_text(encoding="utf-8-sig")):
            key = entry["id"]
            check(key not in baseline, f"重复的课号 {key}")
            baseline[key] = entry
    else:
        print("同目录无 benchmarks.json，仅运行独立复算及物理自检。")
    count = 0
    for key, func in CASES.items():
        params, result = func(samples)
        print(key, "  ".join(f"{name}={v:.13g}" for name,v in result.items()))
        check(all(isfinite(v) for v in result.values()), f"{key} 非有限结果")
        if compare:
            check(key in baseline, f"基准中缺少 {key}")
            entry = baseline[key]
            check(params == entry["parameters"], f"{key} 默认参数不一致")
            ref = entry["result"]
            check(ref.keys() == result.keys(), f"{key} 结果字段不一致")
            for name, value in result.items():
                absolute, relative = TOL.get((key,name), DEFAULT)
                check(isclose(value, ref[name], abs_tol=absolute, rel_tol=relative),
                      f"{key} {name} 超差，复算 {value}，基准 {ref[name]}")
                count += 1
    print(f"独立计算 {len(CASES)} 课，物理自检通过。")
    if compare:
        print(f"默认参数和 {count} 项结果通过比对。")
    if args.csv:
        check(args.csv.suffix.lower() == ".csv", "导出文件请以 .csv 结尾")
        with args.csv.open("w", encoding="utf-8-sig", newline="") as file:
            writer = csv.writer(file)
            writer.writerow(["课号","序列","自变量","自变量单位","自变量值","物理量","物理量单位","数值"])
            writer.writerows(samples)
        print(f"已写入 {len(samples)} 条采样记录，{args.csv}")


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(errors="backslashreplace")
        sys.stderr.reconfigure(errors="backslashreplace")
    try:
        main()
    except (ValueError, ArithmeticError, OSError, KeyError, TypeError) as exc:
        print(f"复核失败，{exc}", file=sys.stderr)
        sys.exit(1)
