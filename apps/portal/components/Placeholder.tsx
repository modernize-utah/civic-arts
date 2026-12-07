type Props = {
  title: string;
  task: string;
  children?: React.ReactNode;
};

export function Placeholder({ title, task, children }: Props) {
  return (
    <>
      <h1>{title}</h1>
      <div className="notice">
        <p className="label">Not built yet</p>
        <p>{task}</p>
        {children}
      </div>
    </>
  );
}
